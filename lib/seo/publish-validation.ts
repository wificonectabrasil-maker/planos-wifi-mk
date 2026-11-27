import { normalizeCanonicalPath } from "@/lib/seo/canonical";

export function validateCanonicalForPublish(
  value: string | null | undefined,
  expectedPath: string | null | undefined,
  canonicalOrigin: string
): string | null {
  const raw = String(value ?? "").trim();
  const expected = normalizeCanonicalPath(expectedPath);
  if (!expected) return "Não foi possível montar a URL canônica esperada para este silo e slug.";
  if (!raw) return `Canonical ausente. O valor esperado é ${expected}.`;
  if (raw.startsWith("//")) return "Canonical inválida: use o caminho do artigo ou o domínio canônico oficial.";

  let pathname = raw;
  if (/^https?:\/\//i.test(raw)) {
    let parsed: URL;
    let origin: URL;
    try {
      parsed = new URL(raw);
      origin = new URL(canonicalOrigin);
    } catch {
      return "Canonical inválida. Confira o domínio e o caminho público do artigo.";
    }
    if (parsed.origin !== origin.origin) {
      return `Canonical aponta para ${parsed.origin}; use o domínio canônico ${origin.origin}.`;
    }
    if (parsed.search || parsed.hash) return "Canonical não pode conter parâmetros de consulta nem fragmento.";
    pathname = parsed.pathname;
  }

  if (/[?#]/.test(pathname)) return "Canonical não pode conter parâmetros de consulta nem fragmento.";
  const normalized = normalizeCanonicalPath(pathname);
  if (!normalized || normalized !== expected) {
    return `Canonical incompatível com o silo e o slug atuais. Esperado: ${expected}.`;
  }
  return null;
}
