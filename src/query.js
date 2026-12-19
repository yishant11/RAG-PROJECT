import { createEmbedding } from "./createEmbedding.js";
import { retrieveRelevantChunks } from "./retrieveRelevantChunk.js";
import { buildContext } from "./buildContext.js";
import { generateResponse } from "./generateResponse.js";
import { config } from "./config.js";

const query = process.argv.slice(2).join(" ").trim() || config.defaultQuery;
const [embedding] = await createEmbedding([query], config.queryTaskType);

const relevantChunks = await retrieveRelevantChunks(embedding);

console.log("Relevant chunks:");
for (const chunk of relevantChunks) {
    console.log(
        `- chunk ${chunk.chunkIndex} | score ${chunk.score.toFixed(4)} | ${chunk.source}`,
    );
}

const context = buildContext(relevantChunks);
console.log("\nBuilt context:\n");
console.log(context || "No matching chunks found.");

const answer = await generateResponse(context, query);
console.log(`\nGemini answer:\n${answer}`);
