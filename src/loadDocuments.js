import { readFile } from "node:fs/promises";

export async function loadDocuments(filePath) {
    return readFile(filePath, "utf-8");
}
