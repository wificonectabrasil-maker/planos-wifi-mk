export type ProvisionalMarker = {
  key: "cover_prompt" | "breathing_prompt" | "remove_after_image" | "breathing_image_marker";
  label: string;
  count: number;
};

const MARKER_PATTERNS: Array<{ key: ProvisionalMarker["key"]; label: string; pattern: RegExp }> = [
  { key: "cover_prompt", label: "[PROMPT DA CAPA]", pattern: /\[\s*prompt\s+da\s+capa\s*\]/giu },
  { key: "breathing_prompt", label: "[PROMPT DE RESPIRO]", pattern: /\[\s*prompt\s+de\s+respiro\s*\]/giu },
  { key: "remove_after_image", label: "[REMOVER APÓS INSERIR A IMAGEM]", pattern: /\[\s*remover\s+apos\s+inserir\s+a\s+imagem\s*\]/giu },
  { key: "breathing_image_marker", label: "AQUI TEM IMAGEM DE RESPIRO", pattern: /\baqui\s+tem\s+imagem\s+de\s+respiro\b/giu },
];

function normalizeMarkerSearchText(value: string) {
  return String(value ?? "")
    .replace(/[\u00a0\u202f\u2007]/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ");
}

/** Detects only the project's explicit temporary markers, never ordinary words such as "prompt" or "ALT". */
export function findProvisionalEditorialMarkers(value: string): ProvisionalMarker[] {
  const text = normalizeMarkerSearchText(value);
  return MARKER_PATTERNS.flatMap(({ key, label, pattern }) => {
    pattern.lastIndex = 0;
    const count = Array.from(text.matchAll(pattern)).length;
    return count ? [{ key, label, count }] : [];
  });
}
