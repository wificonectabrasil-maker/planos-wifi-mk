import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin/auth";
import { buildGeminiGenerateContentUrl, getGeminiApiKey } from "@/lib/ai/gemini";
import { buildSemanticFoundationDiagnostics, extractFrequentTermsPtBr } from "@/lib/seo/semanticFoundation";
import {
  EDITORIAL_SEO_POLICY,
  buildArticlePlanPromptContext,
  buildExpectedLinkAudit,
  buildSemanticAnchorGptBrief,
  buildSemanticAnchorSuggestions,
  buildVisualPlanForArticle,
  findEditorialArticlePlan,
  type SemanticAnchorSuggestion,
} from "@/lib/editorial/content-plan";
import { buildGuardianSupportContext } from "@/lib/editorial/drive-support";
import { buildEditorialManifestoStrategy } from "@/lib/editorial/manifesto-strategy";

export const runtime = "nodejs";

const PROMPT = `Você é o Guardião SEO editorial do Mini WordPress.
Use nicho, tom, fontes e diretrizes da marca como contexto, sem transformá-los em exigências universais.
Autoridade externa primária: Google Search Central — conteúdo útil (https://developers.google.com/search/docs/fundamentals/creating-helpful-content), links rastreáveis (https://developers.google.com/search/docs/crawling-indexing/links-crawlable) e políticas de spam (https://developers.google.com/search/docs/essentials/spam-policies). Aplique esses princípios: conteúdo útil e confiável para pessoas; títulos e âncoras descritivos e naturais; links no contexto; qualifique relações pagas; evite manipulação e keyword stuffing. O Google não define contagem mínima de palavras nem quota ideal de links. Quando regra interna conflitar com essas orientações, siga o Google e explique a divergência; score, plano de silo, KGR e checklist local não são fatores de ranqueamento.
Não repita alertas internos só porque constam em manifesto, plano, checklist, material de apoio ou resposta antiga. Não exija keyword no primeiro H2/parágrafo, densidade, tamanho mínimo, quantidade fixa de seções ou cobertura total de links. Avalie alegações de saúde/comerciais no contexto da frase, da evidência e do risco real; não marque palavras isoladas como “cura” sem uma alegação enganosa ou sem suporte que justifique a revisão.
Avalie se o conteúdo responde à intenção real do leitor, desenvolve o tema com contexto, entidades e relações relevantes, mantém coerência entre título, seções e exemplos, e oferece informação útil, específica e verificável.
Trate termos relacionados e diagnósticos de cobertura como pistas para revisão, nunca como cotas ou obrigação de inserir palavras. Não exija keyword exata, densidade, número fixo de seções ou links.
Avalie links internos pela utilidade contextual, pelo texto-âncora descritivo e pela relação real entre as páginas. Hierarquia do silo e plano editorial são apenas contexto; não use isso, a posição no artigo, volume fixo, nem correspondência exata de keyword como razão isolada para sugerir, exigir ou remover links. Aponte canibalização apenas quando houver sobreposição real de intenção e conteúdo.
Verifique autoria, fontes, riscos YMYL, SEO local e dados visuais apenas quando forem pertinentes ao tema. Preserve fatos, nuance, contexto local e descrições de imagem existentes; não invente experiência, fontes, credenciais ou resultados.

Responda SOMENTE em JSON valido:
{
  "analysis": "Resumo critico focado no guia editorial do projeto",
  "quick_fixes": ["ajuste 1 (fiel ao guia)", "ajuste 2"],
  "suggested_meta_description": "texto curto e claro",
  "suggested_first_paragraph": "abertura direta, natural e adequada à intenção e ao contexto do artigo",
  "lsi_gaps": ["termos semanticos faltando"],
  "pnl_missing_sections": ["contexto ou seção que pode estar ausente, se necessário para responder à intenção"],
  "priority_actions": ["acao 1", "acao 2"],
  "plan_checks": ["contexto editorial opcional, somente se compatível com as orientações do Google e útil ao leitor"],
  "silo_checks": ["relação contextual opcional entre páginas; hierarquia ou link ausente não é falha isolada"],
  "eeat_checks": ["checagem de confianca, autoria, fonte ou promessa sensivel"],
  "local_seo_checks": ["checagem contextual de localidade quando o artigo tratar de região ou serviço local"],
  "anti_cannibalization_checks": ["risco de competicao interna e acao: diferenciar, mover, linkar, canonicalizar ou revisar"],
  "manifesto_checks": ["checagem de alinhamento com diretrizes adicionais do projeto"],
  "bottom_funnel_actions": ["proximo passo editorial apenas se útil para o leitor e adequado à intenção"],
  "strategic_reframe_brief": "brief curto sobre lacuna contextual relevante, se houver, e como tratá-la sem desviar a intenção",
  "internal_link_anchor_suggestions": [
    {
      "targetSlug": "slug tecnico do destino",
      "targetTitle": "titulo do destino",
      "relationship": "pillar-to-support|support-to-pillar|support-to-support",
      "status": "missing|present|weak_anchor",
      "anchorTerms": ["frase curta sem hifen e sem slug completo"],
      "preferredZones": [],
      "insertionGuidance": "orientação somente se houver uma oportunidade contextual natural"
    }
  ],
  "gpt_rewrite_brief": "brief compacto para colar no GPT junto com o artigo e o relatorio de Duplicacao Interna",
  "visual_actions": ["acao visual pendente"],
  "drive_support": ["fonte do Drive usada na revisao"]
}
`;

function truncate(value: string, max: number) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trim()}...`;
}

function buildGuardianRewriteBrief(args: {
  title: string;
  keyword: string;
  lsiGaps: string[];
  pnlMissing: string[];
  priorityActions: string[];
  anchorSuggestions: SemanticAnchorSuggestion[];
  eeatChecks: string[];
  localSeoChecks: string[];
  antiCannibalizationChecks: string[];
  manifestoChecks: string[];
  bottomFunnelActions: string[];
  strategicReframeBrief: string;
}) {
  return [
    "# Brief Guardiao SEO para reescrita",
    `Artigo: ${args.title}.`,
    args.keyword ? `Keyword/intencao: ${args.keyword}.` : "",
    "Use junto com a copia completa do artigo e com o relatorio de Duplicacao Interna. Preserve intenção, fatos, nuance, contexto útil e descrições de imagem existentes.",
    "Revise entidades, relações entre conceitos, cobertura contextual e links internos naturais. Não acrescente termos, seções, links, apelos comerciais ou contexto local apenas para cumprir uma regra.",
    args.strategicReframeBrief,
    args.manifestoChecks.length ? `Manifesto: ${args.manifestoChecks.slice(0, 3).join(" | ")}` : "",
    args.bottomFunnelActions.length ? `Fundo de funil: ${args.bottomFunnelActions.slice(0, 4).join(" | ")}` : "",
    args.lsiGaps.length ? `Conceitos relacionados para avaliar (não inserir por obrigação): ${args.lsiGaps.slice(0, 8).join(", ")}.` : "Termos relacionados: preservar linguagem natural, sem stuffing.",
    args.pnlMissing.length
      ? `Contexto ou estrutura a avaliar conforme a intenção: ${args.pnlMissing.slice(0, 6).join(", ")}.`
      : "Estrutura: manter resposta clara e adequada à intenção.",
    args.priorityActions.length ? `Acoes prioritarias: ${args.priorityActions.slice(0, 4).join(" | ")}.` : "",
    args.eeatChecks.length ? `E-E-A-T/YMYL: ${args.eeatChecks.slice(0, 2).join(" | ")}` : "",
    args.localSeoChecks.length ? `SEO local: ${args.localSeoChecks.slice(0, 2).join(" | ")}` : "",
    args.antiCannibalizationChecks.length
      ? `Anticanibalizacao: ${args.antiCannibalizationChecks.slice(0, 2).join(" | ")}`
      : "",
    buildSemanticAnchorGptBrief({
      title: args.title,
      keyword: args.keyword,
      suggestions: args.anchorSuggestions,
    }),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function sanitizeAnchorSuggestions(
  value: unknown,
  fallback: SemanticAnchorSuggestion[]
): SemanticAnchorSuggestion[] {
  if (!Array.isArray(value)) return fallback;
  const fallbackBySlug = new Map(fallback.map((item) => [item.targetSlug, item]));
  const sanitized = value
    .map((item: any) => {
      const targetSlug = String(item?.targetSlug ?? "").trim();
      const fallbackItem = fallbackBySlug.get(targetSlug);
      if (!targetSlug && !fallbackItem) return null;
      const slug = targetSlug || fallbackItem?.targetSlug || "";
      const anchorTerms = Array.isArray(item?.anchorTerms)
        ? item.anchorTerms
            .map((term: unknown) => String(term ?? "").trim())
            .filter((term: string) => term && !term.includes("-") && !term.includes(slug))
            .slice(0, 5)
        : [];
      const preferredZones = Array.isArray(item?.preferredZones)
        ? item.preferredZones.filter((zone: unknown) => zone === "middle" || zone === "final")
        : [];

      return {
        targetSlug: slug,
        targetTitle: String(item?.targetTitle ?? fallbackItem?.targetTitle ?? slug.replace(/-/g, " ")),
        relationship: (["pillar-to-support", "support-to-pillar", "support-to-support"].includes(item?.relationship)
          ? item.relationship
          : fallbackItem?.relationship ?? "support-to-support") as SemanticAnchorSuggestion["relationship"],
        status: (["missing", "present", "weak_anchor"].includes(item?.status)
          ? item.status
          : fallbackItem?.status ?? "missing") as SemanticAnchorSuggestion["status"],
        anchorTerms: anchorTerms.length ? anchorTerms : fallbackItem?.anchorTerms ?? [],
        preferredZones: preferredZones.length ? preferredZones : fallbackItem?.preferredZones ?? [],
        insertionGuidance: String(item?.insertionGuidance ?? fallbackItem?.insertionGuidance ?? "").trim(),
      };
    })
    .filter((item): item is SemanticAnchorSuggestion => Boolean(item?.targetSlug && item.anchorTerms.length));

  return sanitized.length ? sanitized.slice(0, 8) : fallback;
}

function buildLocalFallback(args: {
  title: string;
  keyword: string;
  metaDescription: string;
  text: string;
  diagnostics: ReturnType<typeof buildSemanticFoundationDiagnostics>;
  planContext: string;
  linkAudit: ReturnType<typeof buildExpectedLinkAudit>;
  anchorSuggestions: SemanticAnchorSuggestion[];
  visualDiagnostics: ReturnType<typeof buildVisualPlanForArticle>["diagnostics"];
  driveSupport: ReturnType<typeof buildGuardianSupportContext>;
  manifestoStrategy: ReturnType<typeof buildEditorialManifestoStrategy>;
}) {
  const lsiGaps = args.diagnostics.coverage.missingRelatedTerms.slice(0, 6);
  const pnlMissing = args.diagnostics.structure.missingSections.slice(0, 5);
  const frequentTerms = extractFrequentTermsPtBr(args.text, { limit: 8 });
  const linkAnchorPriorities = args.anchorSuggestions.filter((item) => item.status !== "present").slice(0, 3);

  const quickFixes: string[] = [];
  if (lsiGaps.length > 0) quickFixes.push(`Avaliar se estes conceitos relacionados são relevantes e estão explicados: ${lsiGaps.slice(0, 3).join(", ")}.`);
  if (pnlMissing.length > 0) quickFixes.push(`Avaliar se falta contexto para responder à intenção: ${pnlMissing.join(", ")}.`);
  if (linkAnchorPriorities.length) {
    quickFixes.push(
      `Avaliar oportunidades de links internos contextualmente úteis: ${linkAnchorPriorities
        .map((item) => `${item.targetTitle} com ${item.anchorTerms.slice(0, 2).join(" ou ")}`)
        .join("; ")}.`
    );
  }
  if (args.visualDiagnostics.warnings.length > 0) {
    quickFixes.push(args.visualDiagnostics.warnings[0]);
  }
  if (!quickFixes.length) {
    quickFixes.push("Manter a estrutura clara e adequada à intenção do leitor.");
    quickFixes.push("Desenvolver relações e exemplos apenas quando ajudarem a explicar o tema.");
  }

  const metaBase =
    args.metaDescription.trim() ||
    `${args.keyword || args.title}: explicação clara e contextual para responder à dúvida do leitor.`;

  const firstParagraphBase = `Este conteúdo explica ${args.keyword || args.title} e apresenta o contexto necessário para compreender o tema.`;
  const priorityActions = [
    args.manifestoStrategy.priorityAction,
    ...(args.anchorSuggestions.some((item) => item.status !== "present") ? ["Revisar oportunidades de links internos com relação contextual clara."] : []),
    ...(args.visualDiagnostics.warnings.length ? ["Resolver pendencias de capa, alt text, OG ou imagem de corpo."] : []),
    ...(lsiGaps.length ? ["Verificar se conceitos relacionados relevantes estão explicados; não inserir termos por cota."] : []),
    ...(pnlMissing.length ? ["Avaliar se falta contexto necessário para responder à intenção do artigo."] : []),
    ...(frequentTerms.length ? [`Avaliar estas expressões já presentes como possíveis variações naturais: ${frequentTerms.slice(0, 4).join(", ")}.`] : []),
  ].slice(0, 4);
  const eeatChecks = [
    "Conferir autoria e fontes quando forem necessárias para sustentar as afirmações deste tema.",
    args.driveSupport.sources.some((source) => source.tags.includes("ymyl"))
      ? "Verificar autoria, experiência e fontes primárias em temas sensíveis."
      : "Aplicar verificações adicionais de confiança somente se o tema exigir.",
  ];
  const localSeoChecks = [
    "Considerar contexto local somente quando for relevante para a intenção e para o tema do artigo.",
    "Não prometer resultados sem evidências.",
  ];
  const antiCannibalizationChecks = [
    "Se o trecho pertencer melhor a outro artigo do silo, reduzir profundidade e criar link interno natural.",
    "Diferenciar exemplos, H2 e promessa editorial quando houver termos muito proximos entre pilar e suporte.",
  ];
  const manifestoChecks = args.manifestoStrategy.manifestoChecks;
  const bottomFunnelActions = args.manifestoStrategy.bottomFunnelActions;
  const strategicReframeBrief = args.manifestoStrategy.strategicReframeBrief;

  return {
    analysis: `Revisão contextual. Cobertura e estrutura são apenas sinais para avaliação editorial, sem metas ou nota de ranking.`,
    quick_fixes: quickFixes.slice(0, 6),
    suggested_meta_description: truncate(metaBase, 155),
    suggested_first_paragraph: truncate(firstParagraphBase, 260),
    lsi_gaps: lsiGaps,
    pnl_missing_sections: pnlMissing,
    priority_actions: priorityActions,
    plan_checks: [
      args.linkAudit
        ? `Referência do plano editorial: ${args.linkAudit.present.length}/${args.linkAudit.expectedTotal} destinos já linkados; ${args.linkAudit.missing.length} sem link identificado para avaliar conforme o contexto.`
        : "Plano editorial não localizado; avaliar relações semânticas com base no conteúdo.",
      "Plano e hierarquia do silo são contexto editorial opcional; não há cotas de links ou exigência de cumprir o plano.",
    ],
    silo_checks: [
      args.linkAudit
        ? `Plano editorial: ${args.linkAudit.missing.length} destinos sem link identificado; isso não é uma falha se não houver conexão útil para o leitor.`
        : "Sem plano editorial localizado; usar o contexto do artigo e do silo como referência.",
    "Confirmar se há sobreposição real de intenção e conteúdo com outro artigo; termos compartilhados, por si só, não indicam canibalização.",
    ],
    eeat_checks: eeatChecks,
    local_seo_checks: localSeoChecks,
    anti_cannibalization_checks: antiCannibalizationChecks,
    manifesto_checks: manifestoChecks,
    bottom_funnel_actions: bottomFunnelActions,
    strategic_reframe_brief: strategicReframeBrief,
    internal_link_anchor_suggestions: args.anchorSuggestions.slice(0, 8),
    gpt_rewrite_brief: buildGuardianRewriteBrief({
      title: args.title,
      keyword: args.keyword,
      lsiGaps,
      pnlMissing,
      priorityActions,
      anchorSuggestions: args.anchorSuggestions,
      eeatChecks,
      localSeoChecks,
      antiCannibalizationChecks,
      manifestoChecks,
      bottomFunnelActions,
      strategicReframeBrief,
    }),
    visual_actions: args.visualDiagnostics.warnings.length
      ? args.visualDiagnostics.warnings
      : ["Plano visual sem bloqueios criticos no momento."],
    drive_support: [
      `Base Drive ativa: ${args.driveSupport.folder.name}.`,
      ...args.driveSupport.sources.slice(0, 4).map((source) => source.title),
    ],
    supportSources: args.driveSupport.sources.map((source) => source.title),
    supportContext: args.driveSupport.supportContext,
  };
}

export async function POST(req: Request) {
  await requireAdminSession();

  let payload: any = {};
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const text = String(payload.text ?? "").slice(0, 12000);
  const issues = Array.isArray(payload.issues) ? payload.issues : [];
  const keyword = String(payload.keyword ?? "").trim();
  const title = String(payload.title ?? "").trim();
  const metaDescription = String(payload.metaDescription ?? "").trim();
  const slug = String(payload.slug ?? "").trim();
  const plan = findEditorialArticlePlan({ slug, keyword, title });
  const planContext = buildArticlePlanPromptContext(plan);
  const linkAudit = buildExpectedLinkAudit(plan, Array.isArray(payload.links) ? payload.links : []);
  const anchorSuggestions = buildSemanticAnchorSuggestions(plan, Array.isArray(payload.links) ? payload.links : []);
  const visualPlan = buildVisualPlanForArticle({
    articlePlan: plan,
    title,
    keyword,
    text,
    outline: Array.isArray(payload.outline) ? payload.outline : [],
    images: Array.isArray(payload.images) ? payload.images : [],
    heroImageUrl: typeof payload.heroImageUrl === "string" ? payload.heroImageUrl : "",
    heroImageAlt: typeof payload.heroImageAlt === "string" ? payload.heroImageAlt : "",
    ogImageUrl: typeof payload.ogImageUrl === "string" ? payload.ogImageUrl : "",
  });
  const driveSupport = buildGuardianSupportContext({
    slug,
    title,
    keyword,
    text,
  });
  const manifestoStrategy = buildEditorialManifestoStrategy({
    articlePlan: plan,
    slug,
    title,
    keyword,
    text,
  });

  const diagnostics = buildSemanticFoundationDiagnostics({
    text,
    keyword,
    relatedTerms: extractFrequentTermsPtBr(text, { limit: 12 }),
    entities: [],
  });

  const localFallback = buildLocalFallback({
    title,
    keyword,
    metaDescription,
    text,
    diagnostics,
    planContext,
    linkAudit,
    anchorSuggestions,
    visualDiagnostics: visualPlan.diagnostics,
    driveSupport,
    manifestoStrategy,
  });
  const contextPayload = {
    plan: plan
      ? {
          siloSlug: plan.siloSlug,
          role: plan.role,
          slug: plan.slug,
          uniqueIntent: plan.uniqueIntent,
        }
      : null,
    linkAudit,
    visualDiagnostics: visualPlan.diagnostics,
    driveSupport: {
      folder: driveSupport.folder,
      sources: driveSupport.sources,
    },
    supportSources: driveSupport.sources,
    supportContext: driveSupport.supportContext,
    internalLinkAnchorSuggestions: anchorSuggestions,
    manifestoStrategy,
  };

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      source: "local_fallback",
      result: localFallback,
      diagnostics,
      ...contextPayload,
    });
  }

  const userPayload = {
    keyword,
    title,
    metaDescription,
    issues,
    text,
    diagnostics,
    planContext,
    driveSupportContext: driveSupport.promptContext,
    supportContext: driveSupport.supportContext,
    seoPolicy: EDITORIAL_SEO_POLICY,
    linkAudit,
    internalLinkAnchorSuggestions: anchorSuggestions,
    manifestoStrategy,
    visualDiagnostics: visualPlan.diagnostics,
  };

  try {
    const response = await fetch(
      buildGeminiGenerateContentUrl(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `${PROMPT}\n\nDados:\n${JSON.stringify(userPayload)}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (!response.ok) {
      return NextResponse.json({
        ok: true,
        source: "local_fallback",
        result: localFallback,
        diagnostics,
        ...contextPayload,
      });
    }

    const data = await response.json().catch(() => null);
    const textResponse = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textResponse || typeof textResponse !== "string") {
      return NextResponse.json({
        ok: true,
        source: "local_fallback",
        result: localFallback,
        diagnostics,
        ...contextPayload,
      });
    }

    try {
      const parsed = JSON.parse(textResponse);
      const parsedAnchorSuggestions = sanitizeAnchorSuggestions(
        parsed?.internal_link_anchor_suggestions,
        localFallback.internal_link_anchor_suggestions
      );
      const parsedManifestoChecks = Array.isArray(parsed?.manifesto_checks)
        ? parsed.manifesto_checks
        : localFallback.manifesto_checks;
      const parsedBottomFunnelActions = Array.isArray(parsed?.bottom_funnel_actions)
        ? parsed.bottom_funnel_actions
        : localFallback.bottom_funnel_actions;
      const parsedStrategicReframeBrief =
        typeof parsed?.strategic_reframe_brief === "string" && parsed.strategic_reframe_brief.trim()
          ? parsed.strategic_reframe_brief
          : localFallback.strategic_reframe_brief;
      return NextResponse.json({
        ok: true,
        source: "ai",
        result: {
          ...parsed,
          plan_checks: Array.isArray(parsed?.plan_checks) ? parsed.plan_checks : localFallback.plan_checks,
          silo_checks: Array.isArray(parsed?.silo_checks) ? parsed.silo_checks : localFallback.silo_checks,
          eeat_checks: Array.isArray(parsed?.eeat_checks) ? parsed.eeat_checks : localFallback.eeat_checks,
          local_seo_checks: Array.isArray(parsed?.local_seo_checks) ? parsed.local_seo_checks : localFallback.local_seo_checks,
          anti_cannibalization_checks: Array.isArray(parsed?.anti_cannibalization_checks)
            ? parsed.anti_cannibalization_checks
            : localFallback.anti_cannibalization_checks,
          visual_actions: Array.isArray(parsed?.visual_actions) ? parsed.visual_actions : localFallback.visual_actions,
          drive_support: Array.isArray(parsed?.drive_support) ? parsed.drive_support : localFallback.drive_support,
          manifesto_checks: parsedManifestoChecks,
          bottom_funnel_actions: parsedBottomFunnelActions,
          strategic_reframe_brief: parsedStrategicReframeBrief,
          internal_link_anchor_suggestions: parsedAnchorSuggestions,
          gpt_rewrite_brief: buildGuardianRewriteBrief({
            title,
            keyword,
            lsiGaps: Array.isArray(parsed?.lsi_gaps) ? parsed.lsi_gaps : localFallback.lsi_gaps,
            pnlMissing: Array.isArray(parsed?.pnl_missing_sections)
              ? parsed.pnl_missing_sections
              : localFallback.pnl_missing_sections,
            priorityActions: Array.isArray(parsed?.priority_actions) ? parsed.priority_actions : localFallback.priority_actions,
            anchorSuggestions: parsedAnchorSuggestions,
            eeatChecks: Array.isArray(parsed?.eeat_checks) ? parsed.eeat_checks : localFallback.eeat_checks,
            localSeoChecks: Array.isArray(parsed?.local_seo_checks)
              ? parsed.local_seo_checks
              : localFallback.local_seo_checks,
            antiCannibalizationChecks: Array.isArray(parsed?.anti_cannibalization_checks)
              ? parsed.anti_cannibalization_checks
              : localFallback.anti_cannibalization_checks,
            manifestoChecks: parsedManifestoChecks,
            bottomFunnelActions: parsedBottomFunnelActions,
            strategicReframeBrief: parsedStrategicReframeBrief,
          }),
          supportSources: Array.isArray(parsed?.supportSources) ? parsed.supportSources : localFallback.supportSources,
          supportContext: typeof parsed?.supportContext === "string" ? parsed.supportContext : localFallback.supportContext,
        },
        diagnostics,
        ...contextPayload,
      });
    } catch {
      return NextResponse.json({
        ok: true,
        source: "ai_text_fallback",
        result: { ...localFallback, analysis: truncate(textResponse, 600) },
        diagnostics,
        ...contextPayload,
      });
    }
  } catch {
    return NextResponse.json({
      ok: true,
      source: "local_fallback",
      result: localFallback,
      diagnostics,
      ...contextPayload,
    });
  }
}
