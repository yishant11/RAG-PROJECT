import { config, getGeminiClient } from "./config.js";

export async function createEmbedding(chunks, taskType = config.documentTaskType) {
    if (!Array.isArray(chunks) || chunks.length === 0) {
        throw new Error(
            "Cannot create embeddings: no text chunks were provided.",
        );
    }

    const embeddings = [];
    const client = getGeminiClient();
    for (let offset = 0; offset < chunks.length; offset += config.geminiEmbeddingBatchSize) {
        const batch = chunks.slice(offset, offset + config.geminiEmbeddingBatchSize);
        const response = await client.models.embedContent({
            model: config.geminiEmbeddingModel,
            contents: batch,
            config: {
                taskType,
                outputDimensionality: config.geminiEmbeddingDimensions,
            },
        });
        const batchEmbeddings = response.embeddings?.map((item) => item.values);
        if (
            !batchEmbeddings ||
            batchEmbeddings.length !== batch.length ||
            batchEmbeddings.some((item) => !item?.length)
        ) {
            throw new Error("Gemini returned an unexpected number of embeddings.");
        }
        embeddings.push(...batchEmbeddings);
    }

    if (embeddings.length !== chunks.length) {
        throw new Error("Gemini returned an unexpected number of embeddings.");
    }

    return embeddings;
}
