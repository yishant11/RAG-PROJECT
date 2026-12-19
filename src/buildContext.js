function getFileName(source) {
    if (!source) return "unknown source";

    try {
        return decodeURIComponent(new URL(source).pathname.split("/").pop());
    } catch {
        return source;
    }
}

export function buildContext(relevantChunks = []) {
    return relevantChunks
        .map((chunk, index) => {
            const fileName = chunk.fileName ?? getFileName(chunk.source);
            const chunkNumber = chunk.chunkIndex ?? index + 1;
            const score = Number.isFinite(chunk.score)
                ? ` | score ${chunk.score.toFixed(4)}`
                : "";
            const text = chunk.text ?? "[Chunk text is missing from the Qdrant payload.]";

            return `File: ${fileName} | Chunk: ${chunkNumber}${score}\n${text}`;
        })
        .join("\n\n");
}
