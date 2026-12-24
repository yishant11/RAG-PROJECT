import { createEmbedding } from "./createEmbedding.js";
import { retrieveRelevantChunks } from "./retrieveRelevantChunk.js";
import { buildContext } from "./buildContext.js";
import { generateResponse } from "./generateResponse.js";
import { config } from "./config.js";
import { retreiveBM25 } from "./retreiveBM25.js";
import { rrf } from "./rrf.js";

const query = process.argv.slice(2).join(" ").trim() || config.defaultQuery;
const [embedding] = await createEmbedding([query], config.queryTaskType);

const vectorChunks = await retrieveRelevantChunks(embedding);

//BM25 - KEYWORD SERACH

const bm25Results = await retreiveBM25(query); // sparse retrieval - BM25 - KEYWORD SEARCH

// RRF
const k = 5; // Number of top results to consider from each retrieval method
const relevantChunks = await rrf([vectorChunks, bm25Results], k);



const context = buildContext(relevantChunks);

const answer = await generateResponse(context, query);
console.log("\nAnswer:", answer);
