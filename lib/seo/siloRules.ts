/**
 * PADRÃO IDEAL DE SILO
 * 
 * Este arquivo define as regras de ouro para arquitetura de silos,
 * linkagem interna, semântica e validação automática.
 */

export const SILO_RULES = {
    // ========================================
    // 1) ESTRUTURA DO SILO
    // ========================================
    structure: {
        minPillars: 1,
        maxPillars: 1, // Apenas 1 pilar por silo
        minSupports: 3,
        maxSupports: 12,
        minAux: 0,
        maxAux: 3,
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
            minWords: 4, // Suportes devem ter keywords longas (4+ palavras)
            specific: true,
            intentClear: true,
            avoid: ["termos amplos", "genéricos"],
        },
        pillar: {
            broad: true, // Pilar é amplo e agregador
            aggregator: true,
        },
        rule: "KGR alimenta a base (suportes), Pilar colhe o topo",
    },

    // ========================================
    // 5) POSICIONAMENTO (1-5 ou 1-N)
    // ========================================
    positioning: {
        pillar: {
            position: 1, // Sempre posição 1
            locked: true,
        },
        support: {
            startPosition: 2,
            maxPosition: 10, // Flexível, mas normalmente 2-5
            orderByImportance: true,
        },
        aux: {
            startPosition: 11, // Apoio vem depois
            flexible: true,
        },
    },

    // ========================================
    // 6) MÉTRICAS E ALERTAS
    // ========================================
    metrics: {
        perPost: {
            required: ["inboundCount", "outboundCount", "linkToPillar"],
        },
        perConnection: {
            required: ["count", "anchors", "anchorQuality", "semanticAlignment"],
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
    const violations: SiloRuleViolation[] = [];

    if (counts.pillars < SILO_RULES.structure.minPillars) {
        violations.push({
            ruleId: "MIN_PILLARS",
            severity: "error",
            message: `Silo precisa de pelo menos ${SILO_RULES.structure.minPillars} post pilar`,
            currentValue: counts.pillars,
            expectedValue: SILO_RULES.structure.minPillars,
        });
    }

    if (counts.pillars > SILO_RULES.structure.maxPillars) {
        violations.push({
            ruleId: "MAX_PILLARS",
            severity: "error",
            message: `Silo deve ter no máximo ${SILO_RULES.structure.maxPillars} post pilar`,
            currentValue: counts.pillars,
            expectedValue: SILO_RULES.structure.maxPillars,
            suggestion: "Considere criar um novo silo ou reorganizar a hierarquia",
        });
    }

    if (counts.supports < SILO_RULES.structure.minSupports) {
        violations.push({
            ruleId: "MIN_SUPPORTS",
            severity: "warning",
            message: `Silo ideal tem entre ${SILO_RULES.structure.minSupports} e ${SILO_RULES.structure.maxSupports} posts de suporte`,
            currentValue: counts.supports,
            expectedValue: SILO_RULES.structure.minSupports,
        });
    }

    if (counts.supports > SILO_RULES.structure.maxSupports) {
        violations.push({
            ruleId: "MAX_SUPPORTS",
            severity: "warning",
            message: `Muitos posts de suporte (ideal: ${SILO_RULES.structure.maxSupports})`,
            currentValue: counts.supports,
            expectedValue: SILO_RULES.structure.maxSupports,
            suggestion: "Considere dividir em sub-silos ou mover alguns para Apoio",
        });
    }

    return violations;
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
