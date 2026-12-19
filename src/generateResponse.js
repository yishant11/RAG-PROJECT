import { config, getGeminiClient } from "./config.js";

export async function generateResponse(context, question) {
    if (typeof question !== "string" || !question.trim()) {
        throw new TypeError("question must be a non-empty string");
    }

    if (typeof context !== "string" || !context.trim()) {
        return "I couldn't find relevant information in the indexed documents to answer that question.";
    }

    const interaction = await getGeminiClient().interactions.create({
        model: config.geminiGenerationModel,
        store: false,
        input: `Answer the question using only the retrieved context below.
         If the context does not contain the answer,
          say that the indexed documents do not provide it.
          Keep the answer concise and do not add unsupported facts.\n\nQuestion:\n${question.trim()}\n\nRetrieved context:\n${context.trim()}`,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
        throw new Error("Gemini returned an empty answer.");
    }

    return answer;
}
