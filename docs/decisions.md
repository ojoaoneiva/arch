# Registro de decisões (ADR)

Uma entrada por decisão. Status: **Aceita** (aprovada pelo autor), **Proposta** (recomendação aguardando confirmação), **Aberta** (depende de spike ou de informação). Mudou uma decisão? Não apague: marque como **Substituída** e crie nova entrada, atualizando os documentos afetados.

Formato: contexto curto, decisão, consequência.

---

### ADR-001 - Aplicativo desktop local-first (Aceita)
Público trabalha offline e com arquivos grandes; um só desenvolvedor precisa de custo de servidor mínimo.
**Decisão:** Electron, Windows primeiro, arquivos locais. **Consequência:** backend pequeno; precisa de assinatura de código e auto-update. Ver [03](03-architecture.md).

### ADR-002 - Código web-first com camada de plataforma (Aceita)
**Decisão:** desenvolver como app web (Vite) e empacotar no Electron, com `PlatformServices` abstraindo arquivos/licença. **Consequência:** abre caminho para demo web futura; exige disciplina para não usar APIs do Electron direto na interface.

### ADR-003 - Modelo BIM é a fonte da verdade (Aceita)
**Decisão:** `core` independente de React, Three.js, Konva e Electron. Renderers só exibem dados derivados. Ver [03](03-architecture.md), [04](04-bim-data-model.md).

### ADR-004 - Toda alteração é um comando (Aceita)
**Decisão:** mutações via comandos invertíveis, agrupados em transações. **Consequência:** desfazer, versões e auditoria vêm do mesmo mecanismo; ferramentas da interface nunca editam o modelo diretamente.

### ADR-005 - Sem kernel geométrico próprio (Aceita)
**Decisão:** usar bibliotecas (Three.js, Manifold, Clipper2, earcut etc.), com checagem de licença obrigatória. Evitar GPL; evitar OpenCascade no início. Ver [05](05-geometry-and-rendering.md).

### ADR-006 - Sem IA até pelo menos a V2 (Aceita)
Custo e complexidade. **Decisão:** nenhum recurso de IA no escopo. Futuro possível: opcional, com chave de API do usuário. A camada de comandos mantém essa porta aberta.

### ADR-007 - Sem colaboração em tempo real (Aceita)
**Decisão:** compartilhamento assíncrono, estilo Revit simplificado, na V2. IDs estáveis e log de comandos preservam o caminho.

### ADR-008 - Normas como base curada offline, sem reproduzir texto (Aceita)
**Decisão:** pacotes de regras com valores, referência e resumos próprios; ficha de terreno preenchida manualmente; lista "o que pesquisar". Sem base municipal automática. Ver [07](07-domain.md).

### ADR-009 - Quantitativos automáticos, preços do usuário (Aceita)
**Decisão:** o app calcula quantidades e exporta tabelas; preços são inseridos pelo usuário. Bases de preço na V2.

### ADR-010 - Interoperabilidade: DXF e PDF no MVP, SKP na V1, DWG/IFC sob demanda (Aceita)
**Decisão:** AutoCAD apenas 2D via DXF; SketchUp apenas 3D via SDK (importar como componentes, exportar como malhas). Revit/Archicad fora. Ver [06](06-integrations.md).

### ADR-011 - i18n completa desde o início; pt-BR primeiro (Aceita)
**Decisão:** separar idioma da interface, idioma dos documentos, unidades, moeda e jurisdição; entregar só pt-BR no MVP; EN/ES na V1 ou depois. Ver [03](03-architecture.md).

### ADR-012 - Convenção de idioma (Proposta)
**Decisão:** código, nomes de arquivo, commits e ADRs em inglês; conteúdo dos documentos e do CLAUDE.md em português do Brasil, com termos técnicos em inglês entre parênteses.

### ADR-013 - Unidades e coordenadas internas (Proposta)
**Decisão:** milímetros em ponto flutuante de 64 bits, Z para cima, radianos, tolerância global explícita. Conversão só na exibição.

### ADR-014 - Formato de arquivo: um único arquivo SQLite (Aceita)
Substitui a proposta anterior (ZIP + JSON). Revit e Archicad usam um único arquivo de projeto com cópia de trabalho, backups e recuperação; SQLite entrega isso com gravação incremental e atômica, abertura rápida de projetos grandes e tecnologia aberta.
**Decisão:** `.arch` = banco SQLite com `schemaVersion`, migrações testadas, cópia de trabalho + salvar atômico + backups rotativos, versões nomeadas dentro do arquivo. Ver [04](04-bim-data-model.md).
**Consequência:** módulo SQLite nativo no Electron e SQLite WASM no navegador; criptografia por senha só na V2.

### ADR-015 - Licenciamento com ativação online e tolerância offline (Proposta; adiada para o M6)
**Decisão:** ativação vinculada a conta e máquina, checagem periódica, uso offline por janela de tolerância (14 dias sugeridos). Até o M5 só existe a interface `LicenseService` "sempre liberado".

### ADR-016 - Lançar MVP e V1 juntos (Aceita, com risco registrado)
**Decisão do autor:** lançar o MVP completo e a V1 para começar a divulgar e validar. **Mitigação proposta:** marcos M0-M5 e beta fechado em M4. Ver [02](02-features-roadmap.md), [10](10-risks-and-spikes.md).

### ADR-017 - Tecnologia de render 2D (Aberta)
Konva, Three.js ortográfico ou PixiJS. **Decisão após spike S1.** A lista de primitivas 2D independente do renderer protege contra a escolha errada.

### ADR-018 - Stack do backend e hospedagem (Aberta, adiada para o M6)
NestJS vs mais leve (Fastify); PostgreSQL gerenciado; Brasil vs exterior. Decisão do autor: **só depois de o MVP funcionar**.

### ADR-019 - Provedor de pagamento, nota fiscal, preço e política comercial (Aberta, adiada para o M6)
Provedor brasileiro vs "merchant of record" internacional; Pix e cartão obrigatórios no Brasil. Decisão do autor: **só no final**.

### ADR-020 - Monorepo com pnpm workspaces (Aceita)
**Decisão:** `apps/` e `packages/` com regras de dependência impostas por lint. Estrutura em [03](03-architecture.md). Criação na Fase 5 (`M0-B1`).

### ADR-021 - Regras de segurança e privacidade obrigatórias (Aceita)
**Decisão:** as regras SEC-01 a SEC-41 de [11](11-security-and-privacy.md) são obrigatórias e fazem parte da definição de pronto. Princípio central: dados do usuário nunca saem da máquina sem consentimento explícito e ADR.

### ADR-022 - Padrões de qualidade de código (Aceita)
**Decisão:** TypeScript estrito, tipos com marca, uniões discriminadas, Zod como fonte de validação, portas e adaptadores, registro de definições, organização por funcionalidade, testes por camada, portões de CI, Storybook. Ver [09](09-quality-and-standards.md).

### ADR-023 - Comercialização por último (Aceita)
**Decisão do autor:** contas, licença, pagamento, hospedagem e preço só no marco M6. Até lá, o app não tem rede nem telemetria. Ver [12](12-implementation-plan.md).

### ADR-024 - Extensibilidade por registro de definições (Proposta)
**Decisão:** `ElementDefinition` e `Tool` registrados em vez de `switch` centrais. Ver [03](03-architecture.md).

### ADR-025 - Spikes antes da Fase 5 (Aceita)
**Decisão:** só dois spikes antes do produto: núcleo geométrico (S2) e render 2D (S1). Código descartável fica em `spikes/`, só com autorização do autor, após a Fase 3. Push/pull (S3) e DXF (S4) viram mini-spikes no início de `M2.8` e `M1.6`. Código de produto só após a Fase 4. Ver [12](12-implementation-plan.md).

### ADR-027 - Estimativa de prazo por medição de velocidade (Aceita)
**Decisão:** a estimativa inicial (9 a 17 meses em tempo integral, palpite) é revista com dados reais ao fim da primeira semana de implementação e do M0. Ver [12](12-implementation-plan.md).

### ADR-029 - Reescopo: MVP centrado em desenho, marcenaria paramétrica e templates (Aceita)
**Contexto:** foco em entregar software funcionando. **Decisão do autor:** o MVP é **desenho 2D e 3D paramétrico + marcenaria paramétrica e modular (valores do usuário geram detalhamento e 3D) + templates de vista e prancha**. Ferramentas essenciais por aba listadas em [02](02-features-roadmap.md). A **V1** completa os ícones que faltam e traz **comercialização** (pagamento, M6). A **V2** traz a **IA com normas**.
**Consequências:** marcenaria paramétrica sobe de V1 para MVP (sai da lista de cortes); fichas de normas, "o que pesquisar" e ficha do terreno saem do MVP; terreno topográfico (ADR-028), tabelas/quantitativos e escadas L/U/rampas vão para a V1 (**PROPOSTO, o autor confirma**). Substitui parcialmente ADR-006 (IA passa de "sem IA até a V2" para "IA com normas na V2", que exige ADR de privacidade) e ADR-008 (a base curada de normas passa para a V2). ADR-016 permanece, mas o lançamento comercial é a V1 com pagamento. Plano em [12](12-implementation-plan.md): M4 reescrito, M5 vira "completar ícones", novo bloco V2.

### ADR-026 - Estrutura de UX para a Fase 4 (Aceita, direção A no gate G1)
**Decisão:** barra superior com abas de ribbon (Arquitetura, Desenho 2D, Modelagem 3D, Anotar, Vistas, Pranchas, Análise; Marcenaria na V1) com grupo **Modificar** sempre visível, **barra lateral única à esquerda** (Propriedades em cima, Navegador embaixo), abas de vistas com alternador 2D/3D/dividido, botão Vista 3D, ViewCube e barra de navegação. Estilo padrão de planta "Executivo cobre". Detalhes em [08](08-ux-ui.md) seção 2.1.

### ADR-030 - Edição por propriedades e faixa enxuta (Aceita)
**Contexto:** revisão do design em 2026-12-16. **Decisão do autor:** a faixa guarda ações; ajustes de vista, prancha e carimbo são feitos nas propriedades, ao clicar no objeto. Estilo, visibilidade, fase e modelo de vista vão para as propriedades da vista. Ferramentas da mesma família viram um botão (Linha, Formas, Hachura, Cota com cota de nível, Chamada). As abas Desenho e Vistas viram uma só, "Vistas" (ícones de desenho, depois de vista, depois de modificar). Camadas viram aba do Navegador. Revisões vão ao lado de Salvar, para o projeto todo. Grade de prancha removida. Ficha do terreno dentro de Tabelas. Vista 3D com sol editável e foto que duplica a vista. Vistas em abas, com tela dividida de divisórias arrastáveis e uma janela solta que pode ser expandida. Ferramentas com mensagem de ajuda, campos numéricos junto ao cursor, guias em vermelho escuro, 1º clique fixa e 2º define a direção (esquadrias, mobiliário) e paredes encadeadas com junção automática.
**Consequências:** complementa a ADR-026 e prevalece sobre o inventário das seções 4 e 4.1 do [08](08-ux-ui.md); detalhes, itens propostos e pontos abertos na seção 2.2. O modelo passa a guardar os dados de vista descritos no [04](04-bim-data-model.md).

### ADR-028 - Terreno com curvas de nível no MVP (Aceita)
**Decisão:** o MVP inclui terreno: limite do lote com recuos (ligado à ficha do terreno) **e** superfície topográfica gerada a partir de curvas de nível (linhas com cota) e pontos cotados, por triangulação. Corte/aterro e paisagismo ficam fora (V2+). Terreno é elemento do modelo BIM (`core`), não geometria de vista. **Pendências:** escolher e checar a licença da biblioteca de triangulação (ex.: Delaunay) e do import de curvas (DXF); estimar o impacto no prazo do MVP (ADR-027); adicionar subentrega ao doc 12.
