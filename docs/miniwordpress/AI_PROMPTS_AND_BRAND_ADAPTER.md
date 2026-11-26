# IA e configuração editorial

Guardian SEO, melhoria de fragmentos, links internos, duplicação e planos visuais mantêm seus contratos de resposta e usam configuração editorial em `brand.config.ts`. Procedimentos Core vivem em `lib/editorial` e `lib/visual-editorial`.

Padrão semântico do Core (26/11/2026): Guardião e revisor de links avaliam intenção, entidades, relações conceituais, contexto e utilidade para o leitor. Cobertura de termos, plano de silo e hierarquia servem como sinais de revisão, não cotas. Não forçar keyword, densidade, seção, âncora ou link; só apontar canibalização quando houver conflito real de intenção/conteúdo. SEO local, E-E-A-T e YMYL permanecem condicionais ao tema. A marca fornece nicho, tom, fontes e restrições pertinentes, sem transformar orientações de uma marca em regras universais do Core.

As fontes de apoio e o plano de artigos começam vazios. Configure materiais pertinentes ao novo tema. Sugestões não devem inventar evidências, credenciais ou experiências; a autoria e as fontes devem ser verificáveis.

Neste checkout, `brand.config.ts` incorpora o relato do atendente da WifiConecta como base institucional: atendimento comercial humano, ajuda na escolha e encaminhamento do pedido após confirmação. A política admite mencionar Claro, Vivo, TIM e provedores de bairro, mantendo disponibilidade, preços, instalação e primeira cobrança sob consulta pelo WhatsApp. Os exemplos comerciais do relato não se tornam ofertas ou depoimentos. Essa identidade pertence ao adaptador da marca e não altera procedimentos nem contratos JSON do Core. Consulte [a base](../wificonecta/BASE-DA-MARCA.md).

Sem chave Gemini, recursos que possuem fallback determinístico continuam funcionando. Funções que exigem geração retornam indicação de configuração ausente. Para respostas de IA externas é necessário configurar o provedor; isso não depende do banco.
