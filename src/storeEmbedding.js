import { randomUUID } from "node:crypto";
import { config, qdrantClient } from "./config.js";

export async function storeEmbedding(embeddings, chunks, source, metadata = {}) {
    if (!Array.isArray(embeddings) || embeddings.length === 0) {
        throw new Error(
            "Cannot store embeddings: no embedding vectors were provided.",
        );
    }
    if (embeddings.length !== chunks.length) {
        throw new Error(
            "The number of embeddings must match the number of chunks.",
        );
    }

    const vectorSize = config.geminiEmbeddingDimensions;
    if (embeddings.some((embedding) => embedding.length !== vectorSize)) {
        throw new Error(`Every embedding must have ${vectorSize} dimensions.`);
    }

    const sourceUrl = source instanceof URL ? source.toString() : String(source);
    let defaultFileName = sourceUrl;
    try {
        defaultFileName = decodeURIComponent(new URL(sourceUrl).pathname.split("/").pop());
    } catch {
        // A plain file name can be stored directly as the source.
    }

    try {
        const { exists } = await qdrantClient.collectionExists(config.qdrantCollection);

        if (!exists) {
            await qdrantClient.createCollection(config.qdrantCollection, {
                vectors: { size: vectorSize, distance: "Cosine" },
            });
        }

        const points = chunks.map((chunk, index) => ({
            id: randomUUID(),
            vector: embeddings[index],
            payload: {
                text: chunk,
                source: sourceUrl,
                fileName: metadata.fileName || defaultFileName,
                chunkIndex: index + 1,
                ...(metadata.documentId ? { documentId: metadata.documentId } : {}),
            },
        }));

        await qdrantClient.upsert(config.qdrantCollection, { points, wait: true });
        return points.length;
    } catch (error) {
        if (error.status === 401 || error.status === 403) {
            throw new Error(
                "Qdrant rejected the request. Set the correct QDRANT_API_KEY in .env.",
                { cause: error },
            );
        }
        throw error;
    }
}
