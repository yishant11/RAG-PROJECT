/**
 * Split text into tokens while preserving punctuation.
 *
 * @param {string} text - Text to tokenize.
 * @param {object} [options]
 * @param {boolean} [options.lowercase=false] - Convert tokens to lowercase.
 * @param {boolean} [options.keepPunctuation=true] - Keep punctuation as tokens.
 * @returns {string[]} The generated tokens.
 */
export function tokenize(text, options = {}) {
    if (typeof text !== "string") {
        throw new TypeError("text must be a string");
    }

    const { lowercase = false, keepPunctuation = true } = options;

    const pattern = keepPunctuation
        ? /\p{L}+(?:['’]\p{L}+)*|\p{N}+(?:[.,]\p{N}+)*|[^\s\p{L}\p{N}]/gu
        : /\p{L}+(?:['’]\p{L}+)*|\p{N}+(?:[.,]\p{N}+)*|[\p{L}\p{N}]+/gu;

    let tokens = text.match(pattern) ?? [];

    if (lowercase) {
        tokens = tokens.map((token) => token.toLocaleLowerCase());
    }

    return tokens;
}
