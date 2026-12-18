import { QdrantClient } from "@qdrant/js-client-rest";
import dotenv from "dotenv";

dotenv.config();

const qdrant = new QdrantClient({
    url: process.env.QDRANT_URL || "http://localhost:6333",
    ...(process.env.QDRANT_API_KEY
        ? { apiKey: process.env.QDRANT_API_KEY }
        : {}),
});

const collectionName = "people";

export async function storeEmbedding(embeddings, chunks, fileUrl) {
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

    const vectorSize = embeddings[0].length;
    try {
        const { exists } = await qdrant.collectionExists(collectionName);

        if (!exists) {
            await qdrant.createCollection(collectionName, {
                vectors: { size: vectorSize, distance: "Cosine" },
            });
        }

        const points = chunks.map((chunk, index) => ({
            id: index + 1,
            vector: embeddings[index],
            payload: {
                text: chunk,
                source: fileUrl.toString(),
                chunkIndex: index + 1,
            },
        }));

        await qdrant.upsert(collectionName, { points, wait: true });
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
