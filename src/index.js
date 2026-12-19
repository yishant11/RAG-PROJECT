import { resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chunkDocuments } from "./chunksDocuments.js";
import { config } from "./config.js";
import { createEmbedding } from "./createEmbedding.js";
import { loadDocuments } from "./loadDocuments.js";
import { storeEmbedding } from "./storeEmbedding.js";

async function indexDocuments() {
    const projectRoot = fileURLToPath(new URL("../", import.meta.url));
    const documentPath = resolve(projectRoot, config.documentPath);
    const documentUrl = pathToFileURL(documentPath);
    const document = await loadDocuments(documentPath);
    const chunks = chunkDocuments(document);

    if (chunks.length === 0) {
        throw new Error(`No text chunks found in ${config.documentPath}.`);
    }

    const embeddings = await createEmbedding(chunks, config.documentTaskType);
    console.log(`Created embeddings for ${chunks.length} chunks.`);
    console.log(`Each embedding has ${embeddings[0].length} dimensions.`);

    const storedCount = await storeEmbedding(embeddings, chunks, documentUrl);
    console.log(`Stored ${storedCount} vectors in Qdrant collection "${config.qdrantCollection}".`);
}

await indexDocuments();
