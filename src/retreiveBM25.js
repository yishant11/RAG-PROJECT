import { loadDocuments } from "./loadDocuments.js";
import { chunkDocuments } from "./chunksDocuments.js";
import { config } from "./config.js";
import { tokenize } from "./Tokenization.js";

export async function retreiveBM25(query) {
    // load documents
    // chunks
    // Tokenization

    const chunks = [];

    for (const filepath of [config.documentPath, "src/docs/elon.txt"]) {
        const paragraph = chunkDocuments(await loadDocuments(filepath));

        // console.log(paragraph);
        for (const [index, text] of paragraph.entries()) {
            const tokens = tokenize(text, {
                lowercase: true,
                keepPunctuation: false,
            });

            // console.log(`Tokens for chunk ${index + 1}:`, tokens);
            chunks.push({
                payload: {
                    text: text,
                    filepath: filepath,
                    paragraphIndex: index + 1,
                },
                tokens,
            });
        }
    }
    const queryTerms = [...new Set(tokenize(query))];
    console.log("Tokens for query:", queryTerms);

    const N = chunks.length;

    const termWeights = queryTerms.map((term) => {
        const df = chunks.filter((chunk) => chunk.tokens.includes(term)).length;
        const idf = Math.log(1 + (N - df + 0.5)) / (df + 0.5);
        return { term, idf };
    });

    // for each chunk, length normalize the term frequency and compute the BM25 score
    const k1 = 1.5;
    const b = 0.75;

    const totalTokens = chunks.reduce(
        (sum, chunk) => sum + chunk.tokens.length,
        0,
    );

    const avgdl = totalTokens / chunks.length;

    const scoredChunks = chunks.map(({ payload, tokens }) => {
        let score = 0;
        for (const { term, idf } of termWeights) {
            const tf = tokens.filter((token) => token === term).length;
            const numerator = tf * (k1 + 1);
            const denominator = tf + k1 * (1 - b + b * (tokens.length / avgdl));
            score += idf * (numerator / denominator);
        }
        return { ...payload, score };
    });

    return(
        scoredChunks
            .filter((chunk) => chunk.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3)
    );
}
retreiveBM25("social networking mobile application");
