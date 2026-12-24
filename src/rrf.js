
export function rrf(resultList, k = 3) {
    // Implementation for Reciprocal Rank Fusion
    const c = 60;
    const fusedMap = new Map();

    console.log("Result list:", resultList);
    for (const results of resultList) {
        let rank = 0;
        for (const result of results) {
            const key = (result.filepath ?? result.fileName ?? result.source) + "_" + (result.paragraphIndex ?? result.chunkIndex);
            console.log("Key:", key);
            // console.log("Score:", result.payload)
            rank = rank + 1;
            if (!fusedMap.has(key)) fusedMap.set(key, { payload: result, score: 0 });
            fusedMap.get(key).score += 1 / (c + rank);
        }
    }
    const topResults = [...fusedMap.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, k)
        .map((entry) => ({ ...entry.payload, score: entry.score }));
    console.log(topResults);
    return topResults;
}
if (process.argv[1]?.endsWith("rrf.js")) setImmediate(() => import("./query.js"));
