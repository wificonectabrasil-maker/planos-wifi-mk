"use client";

import { wordCount } from "./utils/seo";

export function SeoSidebar(props: {
  targetKeyword: string;
  supportingKeywords: string[];
  html: string;
  text: string;
}) {
  const wc = wordCount(props.text);
  const relatedTerms = (props.supportingKeywords ?? []).filter(Boolean);

  return (
    <aside className="rounded-3xl border border-(--border) bg-(--paper) p-6">
      <p className="text-xs text-(--muted-2)">SEO semântico · revisão editorial</p>
      <div className="mt-3 space-y-4 text-sm">
        <div className="rounded-2xl border border-(--border) bg-(--paper) p-4 text-xs text-(--muted-2) space-y-1">
          <p>Palavras no artigo: <span className="text-(--muted)">{wc}</span></p>
          <p>Tema de referência: <span className="text-(--muted)">{props.targetKeyword || "não informado"}</span></p>
          <p>O tema orienta a revisão, sem exigir posição ou frequência exata.</p>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-(--muted-2)">Conceitos relacionados (opcionais)</p>
          {relatedTerms.length === 0 ? (
            <p className="text-xs text-(--muted-3)">Nenhum conceito de apoio cadastrado.</p>
          ) : (
            <p className="text-xs leading-relaxed text-(--muted)">{relatedTerms.join(" · ")}</p>
          )}
        </div>

        <p className="text-xs leading-relaxed text-(--muted-3)">
          Avalie se o artigo responde à intenção e explica o contexto com clareza. Não use score, densidade, contagem mínima de palavras ou checklist de presença como metas.
        </p>
      </div>
    </aside>
  );
}
