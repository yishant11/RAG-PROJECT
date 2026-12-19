import { config, qdrantClient } from "./config.js";

export const retrieveRelevantChunks = async (embedding, limit = config.retrievalLimit) => {
    if (!Array.isArray(embedding) || embedding.length === 0) {
        throw new TypeError("embedding must be a non-empty vector");
    }

    const results = await qdrantClient.query(config.qdrantCollection, {
        query: embedding,
        with_payload: true,
        limit,
    });

    return (results.points ?? []).map((point) => ({
        id: point.id,
        score: point.score,
        source: point.payload?.source,
        fileName: point.payload?.fileName,
        documentId: point.payload?.documentId,
        text: point.payload?.text,
        chunkIndex: point.payload?.chunkIndex,
    }));
};
