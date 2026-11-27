const UNICODE_WORD_TOKEN = /[\p{L}\p{N}]+(?:\/[\p{L}\p{N}]+)*/gu;

function normalizeForTokens(value: string) {
  return String(value ?? "")
    .replace(/[\u00a0\u202f\u2007]/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\bwi[\s\p{Pd}]*fi\b/gu, "wifi");
}

/** Tokenizes editorial text without changing the stored article or keyword. */
export function tokenizeSemanticText(value: string) {
  return normalizeForTokens(value).match(UNICODE_WORD_TOKEN) ?? [];
}

/** Normalized token form for comparisons, preserving technical units such as MB/s. */
export function normalizeSemanticText(value: string) {
  return tokenizeSemanticText(value).join(" ");
}

/** Counts whole words and phrases, with accent and approved Wi-Fi spelling normalization. */
export function countSemanticOccurrences(text: string, phrase: string) {
  const source = tokenizeSemanticText(text);
  const target = tokenizeSemanticText(phrase);
  if (!source.length || !target.length || target.length > source.length) return 0;

  let count = 0;
  for (let index = 0; index <= source.length - target.length; index += 1) {
    let matches = true;
    for (let offset = 0; offset < target.length; offset += 1) {
      if (source[index + offset] !== target[offset]) {
        matches = false;
        break;
      }
    }
    if (!matches) continue;
    count += 1;
    index += target.length - 1;
  }
  return count;
}

export function semanticWordCount(text: string) {
  return tokenizeSemanticText(text).length;
}
