
const DEFAULT_CHUNK_SIZE = 500;
const DEFAULT_OVERLAP = 50;

function chunkText(
    text,
    chunkSize = DEFAULT_CHUNK_SIZE,
    overlap = DEFAULT_OVERLAP
) {
    if (typeof text !== "string" || !text.trim()) {
        return [];
    }

    if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize) {
        throw new Error("Invalid chunk size or overlap");
    }

    const words = text.trim().split(/\s+/);
    const chunks = [];

    let start = 0;
    let chunkIndex = 0;

    while (start < words.length) {
        const end = Math.min(start + chunkSize, words.length);

        chunks.push({
            chunkIndex,
            content: words.slice(start, end).join(" "),
            wordCount: end - start
        });

        chunkIndex++;

        if (end === words.length) break;

        start = end - overlap;
    }

    return chunks;
}

module.exports = { chunkText };
