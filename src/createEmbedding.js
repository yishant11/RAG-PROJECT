import { config, getGeminiClient } from "./config.js";

export async function createEmbedding(chunks, taskType = config.documentTaskType) {
    if (!Array.isArray(chunks) || chunks.length === 0) {
        throw new Error(
            "Cannot create embeddings: no text chunks were provided.",
        );
    }

    const response = await getGeminiClient().models.embedContent({
        model: config.geminiEmbeddingModel,
        contents: chunks,
        config: {
            taskType,
            outputDimensionality: config.geminiEmbeddingDimensions,
        },
    });

    const embeddings = response.embeddings?.map((item) => item.values);
    if (
        !embeddings ||
        embeddings.length !== chunks.length ||
        embeddings.some((item) => !item?.length)
    ) {
        throw new Error("Gemini returned an unexpected number of embeddings.");
    }

    return embeddings;
}
