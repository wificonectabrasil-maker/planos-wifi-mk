/**
 * PADRÃO IDEAL DE SILO
 * 
 * Este arquivo contém orientações internas para organizar conteúdo.
 * Não representa fatores de ranking nem deve impor quotas editoriais.
 */

export const SILO_RULES = {
    // ========================================
    // 1) ESTRUTURA DO SILO
    // ========================================
    structure: {
        minPillars: 0,
        maxPillars: null,
        minSupports: 0,
        maxSupports: null,
        minAux: 0,
        maxAux: null,
    },

    // ========================================
    // 2) LINKAGEM INTERNA (REGRAS DE OURO)
    // ========================================
    linking: {
        // Sugestao editorial: manter relacao com o pilar quando ela for util.
        supportToPillar: {
            min: 0,
            max: null, // Sem cota; evitar repeticao artificial em cada texto.
            mandatory: false,
            recommendation: "Linkar quando o pilar ampliar o contexto para o leitor.",
        },

        // Pilar → Suportes
        pillarToSupports: {
            coverage: null, // Avaliar cada destino pelo contexto e pela utilidade.
            mandatory: false,
            recommendation: "Referenciar os suportes que complementem a secao e a intencao.",
        },

        // Suporte → Suporte
        supportToSupport: {
            max: null,
            warning: "Revise ligacoes repetitivas ou sem contexto; nao existe cota fixa por papel.",
        },

        // Cross-silo (entre silos)
        crossSilo: {
            max: null,
            onlyPillars: false,
            warning: "Links entre silos devem ser contextuais e claros para o leitor.",
        },

        // Internos totais por post: informacao para auditoria, sem metas de contagem.
        totalInternal: {
            post: {
                min: 0,
                ideal: null,
                max: null,
                warning: "Investigue apenas padroes artificiais ou que prejudiquem a leitura.",
            },
            pillar: {
                min: 0,
                ideal: null,
                max: null,
                warning: "Nao existe numero ideal fixo; mantenha navegacao util e legivel.",
            },
        },

        // Externos totais por post
        totalExternal: {
            min: 0,
            ideal: null,
            max: null,
        },
    },

    // ========================================
    // 3) PADRÃO DE ÂNCORAS (SEMÂNTICA)
    // ========================================
    anchors: {
        // Âncoras genéricas (EVITAR)
        generic: [
            "clique aqui",
            "saiba mais",
            "leia mais",
            "veja mais",
            "confira",
            "acesse",
            "novo post",
            "artigo",
            "post",
            "aqui",
            "here",
            "read more",
            "click here",
            "saiba tudo",
            "veja aqui",
        ],

        // Qualidade de âncora
        quality: {
            strong: {
                minScore: 70,
                criteria: [
                    "Descreve o destino com clareza no contexto",
                    "Usa linguagem natural; correspondencia exata nao e obrigatoria",
                ],
            },
            medium: {
                minScore: 40,
                criteria: [
                    "Parcialmente descritiva",
                    "Sinônimos do termo-chave",
                ],
            },
            weak: {
                maxScore: 39,
                criteria: [
                    "Genérica",
                    "Não relacionada ao destino",
                ],
            },
        },

        // Regra de ouro
        goldenRule: "Âncora boa = alguém entende para onde vai SEM clicar",
    },

    // ========================================
    // 4) KGR INTERNO (SEM GOOGLE)
    // ========================================
    kgr: {
        support: {
            minWords: 0,
            specific: false,
            intentClear: false,
            avoid: [],
        },
        pillar: {
            broad: false,
            aggregator: false,
        },
        rule: "Brief e hierarquia são contexto; intenção, utilidade e clareza prevalecem.",
    },

    // ========================================
    // 5) POSICIONAMENTO (1-5 ou 1-N)
    // ========================================
    positioning: {
        pillar: {
            position: null,
            locked: false,
        },
        support: {
            startPosition: 2,
            maxPosition: null,
            orderByImportance: true,
        },
        aux: {
            startPosition: null,
            flexible: true,
        },
    },

    // ========================================
    // 6) MÉTRICAS E ALERTAS
    // ========================================
    metrics: {
        perPost: {
            required: [],
        },
        perConnection: {
            required: [],
        },
    },

    alerts: {
        // Sinais de revisao; nenhum padrao de arquitetura deve bloquear uma ligacao contextual.
        critical: [
            {
                id: "SUPPORT_NO_PILLAR_LINK",
                message: "Avaliar se o pilar complementa este suporte",
                severity: "info",
            },
            {
                id: "ORPHAN_POST",
                message: "Pagina sem link interno de entrada; avaliar descoberta e navegacao",
                severity: "warning",
            },
        ],

        // Alertas fortes
        strong: [
            {
                id: "PILLAR_INCOMPLETE_COVERAGE",
                message: "Pilar sem referencias contextuais para alguns suportes",
                severity: "warning",
            },
            {
                id: "EXCESSIVE_OUTBOUND",
                message: "Revisar links de saida somente se houver padrao artificial ou ruido",
                severity: "warning",
            },
            {
                id: "SUPPORT_WEB",
                message: "Revisar conexoes entre suportes somente se nao forem uteis ao leitor",
                severity: "warning",
            },
        ],

        // Alertas médios
        medium: [
            {
                id: "WEAK_ANCHOR",
                message: "Âncora genérica em link importante",
                severity: "info",
            },
            {
                id: "LOW_SEMANTIC_ALIGNMENT",
                message: "Baixo alinhamento semântico",
                severity: "info",
            },
        ],
    },

    // ========================================
    // 7) FLUXO DE AUTORIDADE
    // ========================================
    authority: {
        direction: "contextual",
        validation: {
            pillarHighestIn: false,
            supportsPushToPillar: false,
            pillarDistributes: false,
        },
        rules: [
            "Hierarquia organiza o conteudo, mas nao determina a pertinencia de cada link",
            "Cada ligacao deve ser compreensivel e util no contexto do leitor",
        ],
    },

    // ========================================
    // 8) MODO ESTRITO (VALIDAÇÃO RÍGIDA)
    // ========================================
    strictMode: {
        enabled: false,
        rules: [],
    },
} as const;

// ========================================
// VALIDADORES AUTOMÁTICOS
// ========================================

export type SiloRuleViolation = {
    ruleId: string;
    severity: "error" | "warning" | "info";
    message: string;
    postId?: string;
    targetPostId?: string;
    currentValue?: number;
    expectedValue?: number | string;
    suggestion?: string;
};

export function validateSiloStructure(counts: {
    pillars: number;
    supports: number;
    aux: number;
}): SiloRuleViolation[] {
    // Role counts are a project navigation choice, not a search policy. Keep
    // this function compatible while avoiding a score/error for arbitrary quotas.
    void counts;
    return [];
}

export function isGenericAnchor(anchor: string): boolean {
    const normalized = anchor
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return SILO_RULES.anchors.generic.some((generic) => normalized === generic);
}
