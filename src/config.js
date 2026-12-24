import { GoogleGenAI } from "@google/genai";
import { QdrantClient } from "@qdrant/js-client-rest";
import dotenv from "dotenv";

dotenv.config({ quiet: true });

function positiveInteger(value, fallback, name) {
    if (value === undefined || value === "") return fallback;

    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed < 1) {
        throw new Error(`${name} must be a positive integer.`);
    }

    return parsed;
}

export const config = Object.freeze({
    geminiEmbeddingModel:
        process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
    geminiGenerationModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    geminiEmbeddingDimensions: positiveInteger(
        process.env.GEMINI_EMBEDDING_DIMENSIONS,
        3072,
        "GEMINI_EMBEDDING_DIMENSIONS",
    ),
    geminiEmbeddingBatchSize: positiveInteger(
        process.env.GEMINI_EMBEDDING_BATCH_SIZE,
        64,
        "GEMINI_EMBEDDING_BATCH_SIZE",
    ),
    qdrantUrl: process.env.QDRANT_URL || "http://localhost:6333",
    qdrantApiKey: process.env.QDRANT_API_KEY || undefined,
    qdrantCollection: process.env.QDRANT_COLLECTION || "people",
    serverPort: positiveInteger(process.env.PORT, 3000, "PORT"),
    frontendOrigins: (process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5173,http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    uploadDirectory: process.env.RAG_UPLOAD_DIRECTORY || "data/uploads",
    maxUploadBytes: positiveInteger(
        process.env.RAG_MAX_UPLOAD_BYTES,
        1_000_000,
        "RAG_MAX_UPLOAD_BYTES",
    ),
    maxQueryCharacters: positiveInteger(
        process.env.RAG_MAX_QUERY_CHARACTERS,
        1000,
        "RAG_MAX_QUERY_CHARACTERS",
    ),
    chunkSize: positiveInteger(
        process.env.RAG_CHUNK_SIZE,
        1000,
        "RAG_CHUNK_SIZE",
    ),
    retrievalLimit: positiveInteger(
        process.env.RAG_RETRIEVAL_LIMIT,
        5,
        "RAG_RETRIEVAL_LIMIT",
    ),
    documentPath: process.env.RAG_DOCUMENT_PATH || "src/docs/sam.txt" || 'src/docs/elon.txt',
    defaultQuery:
        process.env.RAG_DEFAULT_QUERY ||
        "when and where elon musk born ?",
    documentTaskType: "RETRIEVAL_DOCUMENT",
    queryTaskType: "QUESTION_ANSWERING",
});

let geminiClient;

export function getGeminiClient() {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error(
            "Missing GEMINI_API_KEY. Add it to the project .env file.",
        );
    }

    geminiClient ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return geminiClient;
}

export const qdrantClient = new QdrantClient({
    url: config.qdrantUrl,
    ...(config.qdrantApiKey ? { apiKey: config.qdrantApiKey } : {}),
});
