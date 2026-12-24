const DEFAULT_CHUNK_SIZE = Number(process.env.CHUNK_SIZE) || 500;
const DEFAULT_OVERLAP = Number(process.env.CHUNK_OVERLAP) || 50;
const MAX_CHARS_PER_CHUNK = 6000;

function validateChunkParams(chunkSize, overlap) {
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error("Invalid chunk size: must be a positive integer.");
  }
  if (!Number.isInteger(overlap) || overlap < 0 || overlap >= chunkSize) {
    throw new Error("Invalid chunk overlap: must be >= 0 and less than chunk size.");
  }
}

function tokenizeWithMetadata(text, pageNumber = null) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const tokens = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      // Truncate abnormally long single tokens to respect embedding model limits
      const word = words[i].length > 200 ? words[i].slice(0, 200) : words[i];
      tokens.push({
        word,
        pageNumber,
        isParagraphEnd: i === words.length - 1
      });
    }
  }

  return tokens;
}

function findBestBreakEnd(tokens, start, tentativeEnd, chunkSize) {
  if (tentativeEnd >= tokens.length) {
    return tokens.length;
  }

  // Look back up to 15% of chunkSize to break cleanly on a paragraph boundary
  const minBreak = Math.max(start + Math.floor(chunkSize * 0.85), start + 1);
  for (let i = tentativeEnd - 1; i >= minBreak; i--) {
    if (tokens[i].isParagraphEnd) {
      return i + 1;
    }
  }

  return tentativeEnd;
}

function buildChunkContent(slice) {
  let content = slice.map((t) => t.word).join(" ");
  if (content.length > MAX_CHARS_PER_CHUNK) {
    content = content.slice(0, MAX_CHARS_PER_CHUNK).trim();
  }
  return content;
}

function chunkText(
  text,
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP
) {
  validateChunkParams(chunkSize, overlap);

  if (typeof text !== "string" || !text.trim()) {
    return [];
  }

  const tokens = tokenizeWithMetadata(text.trim(), null);
  if (tokens.length === 0) {
    return [];
  }

  const chunks = [];
  let start = 0;
  let chunkIndex = 0;

  while (start < tokens.length) {
    const tentativeEnd = Math.min(start + chunkSize, tokens.length);
    const end = findBestBreakEnd(tokens, start, tentativeEnd, chunkSize);
    const slice = tokens.slice(start, end);
    const content = buildChunkContent(slice);

    if (content.length > 0) {
      chunks.push({
        chunkIndex,
        content,
        wordCount: slice.length
      });
      chunkIndex++;
    }

    if (end >= tokens.length) break;

    const nextStart = end - overlap;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

function chunkDocument({
  text,
  pages = [],
  documentId,
  userId = null,
  filename = "document.pdf",
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP
}) {
  validateChunkParams(chunkSize, overlap);

  let tokens = [];

  if (Array.isArray(pages) && pages.length > 0) {
    for (const page of pages) {
      if (page && typeof page.text === "string" && page.text.trim()) {
        const pageTokens = tokenizeWithMetadata(
          page.text.trim(),
          Number.isInteger(page.pageNumber) ? page.pageNumber : null
        );
        tokens.push(...pageTokens);
      }
    }
  } else if (typeof text === "string" && text.trim()) {
    tokens = tokenizeWithMetadata(text.trim(), null);
  }

  if (tokens.length === 0) {
    return [];
  }

  const chunks = [];
  let start = 0;
  let chunkIndex = 0;

  while (start < tokens.length) {
    const tentativeEnd = Math.min(start + chunkSize, tokens.length);
    const end = findBestBreakEnd(tokens, start, tentativeEnd, chunkSize);
    const slice = tokens.slice(start, end);
    const content = buildChunkContent(slice);

    if (content.length > 0) {
      const pageNumbers = slice
        .map((t) => t.pageNumber)
        .filter((p) => Number.isInteger(p));

      const minPage = pageNumbers.length > 0 ? Math.min(...pageNumbers) : null;
      const maxPage = pageNumbers.length > 0 ? Math.max(...pageNumbers) : null;
      const pageRange =
        minPage === null
          ? null
          : minPage === maxPage
            ? String(minPage)
            : `${minPage}-${maxPage}`;

      chunks.push({
        chunkId: `doc_${documentId}_chunk_${chunkIndex}`,
        documentId: Number(documentId),
        userId: userId !== null && userId !== undefined ? Number(userId) : null,
        chunkIndex,
        content,
        wordCount: slice.length,
        pageNumber: minPage,
        pageRange,
        filename
      });
      chunkIndex++;
    }

    if (end >= tokens.length) break;

    const nextStart = end - overlap;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

module.exports = {
  DEFAULT_CHUNK_SIZE,
  DEFAULT_OVERLAP,
  chunkText,
  chunkDocument,
  validateChunkParams
};
