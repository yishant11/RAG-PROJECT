import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chunkDocuments } from "./chunksDocuments.js";
import { config, qdrantClient } from "./config.js";
import { createEmbedding } from "./createEmbedding.js";
import { generateResponse } from "./generateResponse.js";
import { loadDocuments } from "./loadDocuments.js";
import { retrieveRelevantChunks } from "./retrieveRelevantChunk.js";
import { storeEmbedding } from "./storeEmbedding.js";
import { buildContext } from "./buildContext.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const uploadDirectory = resolve(projectRoot, config.uploadDirectory);

const securityHeaders = {
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-frame-options": "DENY",
    "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

function sendJson(response, statusCode, body) {
    response.writeHead(statusCode, {
        ...securityHeaders,
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
    });
    response.end(JSON.stringify(body));
}

async function readJson(request, maxBytes) {
    const parts = [];
    let size = 0;

    for await (const part of request) {
        size += part.length;
        if (size > maxBytes) {
            const error = new Error("Request is too large.");
            error.statusCode = 413;
            throw error;
        }
        parts.push(part);
    }

    try {
        return JSON.parse(Buffer.concat(parts).toString("utf8"));
    } catch {
        const error = new Error("Request body must be valid JSON.");
        error.statusCode = 400;
        throw error;
    }
}

function cleanFileName(value) {
    const input = typeof value === "string" ? value : "";
    const name = basename(input.replaceAll("\\", "/"))
        .normalize("NFKC")
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .trim()
        .slice(0, 120);

    if (!name || extname(name).toLowerCase() !== ".txt") {
        const error = new Error("Upload a plain text file with a .txt extension.");
        error.statusCode = 400;
        throw error;
    }

    return name;
}

function isAllowedOrigin(origin) {
    return config.frontendOrigins.some((allowedOrigin) => {
        if (!allowedOrigin.includes("*")) return allowedOrigin === origin;
        const pattern = allowedOrigin
            .split("*")
            .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, "\\$&"))
            .join("[^/]+");
        return new RegExp(`^${pattern}$`).test(origin);
    });
}

function applyCors(request, response) {
    const origin = request.headers.origin;
    if (!origin) return true;
    if (!isAllowedOrigin(origin)) return false;
    response.setHeader("access-control-allow-origin", origin);
    response.setHeader("vary", "Origin");
    response.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
    response.setHeader("access-control-allow-headers", "Content-Type");
    return true;
}

async function handleRequest(request, response) {
    if (!applyCors(request, response)) {
        sendJson(response, 403, { error: "This website is not allowed to use the API." });
        return;
    }
    if (request.method === "OPTIONS") {
        response.writeHead(204, securityHeaders);
        response.end();
        return;
    }
    const requestUrl = new URL(request.url, "http://localhost");
    const { pathname } = requestUrl;

    if (request.method === "GET" && pathname === "/api/status") {
        let qdrantConnected = false;
        let qdrantError;
        try {
            await qdrantClient.collectionExists(config.qdrantCollection);
            qdrantConnected = true;
        } catch (error) {
            const status = Number(error.status ?? error.statusCode);
            qdrantError = Number.isInteger(status)
                ? `Qdrant returned HTTP ${status}. Check the database API key.`
                : "Qdrant is unreachable. Check QDRANT_URL and the cluster status.";
            console.error("Qdrant health check failed:", qdrantError);
        }
        sendJson(response, 200, {
            qdrantConnected,
            ...(qdrantError ? { qdrantError } : {}),
            geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        });
        return;
    }

    if (request.method === "POST" && pathname === "/api/documents") {
        const body = await readJson(request, config.maxUploadBytes + 4096);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            const error = new Error("Request body must contain a document name and text.");
            error.statusCode = 400;
            throw error;
        }
        const fileName = cleanFileName(body.name);
        if (typeof body.content !== "string" || !body.content.trim()) {
            const error = new Error("The selected text file is empty.");
            error.statusCode = 400;
            throw error;
        }
        if (Buffer.byteLength(body.content, "utf8") > config.maxUploadBytes) {
            const error = new Error("File exceeds the configured upload size limit.");
            error.statusCode = 413;
            throw error;
        }

        const documentId = randomUUID();
        const documentPath = resolve(uploadDirectory, `${documentId}.txt`);
        await writeFile(documentPath, body.content, { encoding: "utf8", flag: "wx" });

        const document = await loadDocuments(documentPath);
        const chunks = chunkDocuments(document);
        if (!chunks.length) {
            const error = new Error("No text chunks could be created from this file.");
            error.statusCode = 400;
            throw error;
        }

        const embeddings = await createEmbedding(chunks, config.documentTaskType);
        const storedCount = await storeEmbedding(embeddings, chunks, fileName, {
            documentId,
            fileName,
        });

        sendJson(response, 201, { documentId, fileName, chunks: storedCount });
        return;
    }

    const documentMatch = pathname.match(/^\/api\/documents\/([0-9a-f-]{36})$/i);
    if (request.method === "GET" && documentMatch) {
        const documentPath = resolve(uploadDirectory, `${documentMatch[1]}.txt`);
        try {
            const content = await readFile(documentPath);
            response.writeHead(200, {
                ...securityHeaders,
                "content-type": "text/plain; charset=utf-8",
                "cache-control": "private, no-store",
            });
            response.end(content);
        } catch (error) {
            if (error.code === "ENOENT") {
                sendJson(response, 404, { error: "Document not found." });
                return;
            }
            throw error;
        }
        return;
    }

    if (request.method === "POST" && pathname === "/api/query") {
        const body = await readJson(request, 64 * 1024);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            const error = new Error("Request body must contain a question.");
            error.statusCode = 400;
            throw error;
        }
        const question = typeof body.question === "string" ? body.question.trim() : "";
        if (!question) {
            const error = new Error("Enter a question to search your documents.");
            error.statusCode = 400;
            throw error;
        }
        if (question.length > config.maxQueryCharacters) {
            const error = new Error(`Question is limited to ${config.maxQueryCharacters} characters.`);
            error.statusCode = 400;
            throw error;
        }

        const [embedding] = await createEmbedding([question], config.queryTaskType);
        const sources = await retrieveRelevantChunks(embedding);
        const context = buildContext(sources);
        const answer = await generateResponse(context, question);
        sendJson(response, 200, {
            answer,
            sources: sources.map((source) => ({
                id: source.id,
                score: source.score,
                fileName: source.fileName,
                documentId: source.documentId,
                chunkIndex: source.chunkIndex,
                text: source.text,
                source: source.source,
            })),
        });
        return;
    }

    sendJson(response, 404, { error: "Not found." });
}

await mkdir(uploadDirectory, { recursive: true });

const server = createServer((request, response) => {
    handleRequest(request, response).catch((error) => {
        const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
        if (statusCode >= 500) console.error("Request failed:", error.message);
        if (!response.headersSent) {
            sendJson(response, statusCode, {
                error: statusCode >= 500
                    ? "Something went wrong while processing your request. Check the server log."
                    : error.message,
            });
        } else {
            response.destroy();
        }
    });
});

server.listen(config.serverPort, "0.0.0.0", () => {
    console.log(`RAG workspace is ready at http://localhost:${config.serverPort}`);
});
