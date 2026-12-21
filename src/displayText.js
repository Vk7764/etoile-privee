function countOccurrences(text, character) {
  return [...text].filter((value) => value === character).length;
}

export function normalizeMessageQuotes(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return '';

  const straightCount = countOccurrences(text, '"');
  if (straightCount % 2 === 1) {
    if (text.startsWith('"') && !text.endsWith('"')) return text.slice(1).trimStart();
    if (text.endsWith('"') && !text.startsWith('"')) return text.slice(0, -1).trimEnd();
  }

  const curlyOpenCount = countOccurrences(text, '“');
  const curlyCloseCount = countOccurrences(text, '”');
  if (curlyOpenCount > curlyCloseCount && text.startsWith('“')) {
    return text.slice(1).trimStart();
  }
  if (curlyCloseCount > curlyOpenCount && text.endsWith('”')) {
    return text.slice(0, -1).trimEnd();
  }

  return text;
}
