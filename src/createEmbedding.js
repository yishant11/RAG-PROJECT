import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY. Add it to the project .env file.");
}

const googleAI = new GoogleGenAI({ apiKey });

export async function createEmbedding(chunks) {
    if (!Array.isArray(chunks) || chunks.length === 0) {
        throw new Error(
            "Cannot create embeddings: no text chunks were provided.",
        );
    }

    const response = await googleAI.models.embedContent({
        model: "gemini-embedding-001",
        contents: chunks,
        config: { taskType: "RETRIEVAL_DOCUMENT" },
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
