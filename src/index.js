import { chunkDocuments } from "./chunksDocuments.js";
import { createEmbedding } from "./createEmbedding.js";
import { loadDocuments } from "./loadDocuments.js";
import { storeEmbedding } from "./storeEmbedding.js";

const fileUrl = new URL("./docs/sam.txt", import.meta.url);
const document = await loadDocuments(fileUrl);
const chunks = chunkDocuments(document, 1000);

for (const [index, chunk] of chunks.entries()) {
  console.log(
    `\n========== Chunk ${index + 1}/${chunks.length} (${chunk.length} characters) ==========`,
  );
  console.log(chunk);
}

const embeddings = await createEmbedding(chunks);

console.log(`Created embeddings for ${chunks.length} chunks.`);
console.log(`Each embedding has ${embeddings[0].length} dimensions.`);

const storedCount = await storeEmbedding(embeddings, chunks, fileUrl);
console.log(`Stored ${storedCount} vectors in the Qdrant collection "people".`);
