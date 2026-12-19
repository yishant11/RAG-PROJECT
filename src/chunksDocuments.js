import { config } from "./config.js";

export function chunkDocuments(documents, chunkSize = config.chunkSize) {
    if (typeof documents !== "string") {
        throw new TypeError("documents must be a string");
    }
    if (!Number.isInteger(chunkSize) || chunkSize < 1) {
        throw new RangeError("chunkSize must be a positive integer");
    }

    const paragraphs = documents.split(/\s*\n\s*\n\s*/);
    const chunks = [];
    let currentChunk = "";

    for (const paragraph of paragraphs) {
        const text = paragraph.trim();
        if (!text) continue;

        // Split unusually long paragraphs so every chunk stays within the limit.
        for (let offset = 0; offset < text.length; offset += chunkSize) {
            const part = text.slice(offset, offset + chunkSize);
            if (currentChunk && currentChunk.length + part.length + 2 > chunkSize) {
                chunks.push(currentChunk);
                currentChunk = "";
            }

            currentChunk = currentChunk ? `${currentChunk}\n\n${part}` : part;
            if (currentChunk.length === chunkSize) {
                chunks.push(currentChunk);
                currentChunk = "";
            }
        }
    }

    if (currentChunk) chunks.push(currentChunk);
    return chunks;
}
