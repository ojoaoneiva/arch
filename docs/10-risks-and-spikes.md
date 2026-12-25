# 10 - Riscos e spikes

## Riscos [ordenados por impacto no sucesso do projeto]

| # | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | **Escopo grande para um desenvolvedor**, agravado por lançar MVP + V1 juntos sem sinal de demanda antes | Alta | Muito alto | Marcos internos (M0-M5), beta fechado em M4, cortar V1 antes de cortar qualidade do MVP |
| R2 | Geometria: paredes com junções/aberturas, vistas derivadas (cortes, elevações com linhas ocultas) | Alta | Muito alto | Spike S2 antes de qualquer outra coisa; usar Manifold/Clipper2; aceitar limitações iniciais |
| R3 | Push/pull e modelagem livre integrados ao modelo BIM | Média | Alto | Spike S3; escopo reduzido no MVP |
| R4 | Render 2D não aguenta desenhos densos | Média | Alto | Three.js decidido sem spike (ADR-039); benchmarks no M0-B10; lista de primitivas independente do renderer |
| R5 | Fidelidade de DXF (cotas, hachuras, blocos) | Média | Médio | Corpus de arquivos reais; importar como base, não prometer conversão perfeita |
| R6 | SKP: biblioteca nova feita por engenharia reversa (OpenSKP), versões futuras do formato, memória em arquivos grandes, questão jurídica | Média | Médio | OpenSKP com versão fixada atrás de adaptador, corpus de arquivos reais, limite de tamanho, fork se abandonada; glTF/OBJ de segurança; SDK como plano B (ADR-040) |
| R7 | Conteúdo: biblioteca BR e base de normas dão muito trabalho manual e têm risco de direitos | Alta | Médio | Começar pequeno; ativos paramétricos próprios; só valores e referências; registrar licença de cada ativo |
| R8 | Pirataria em app offline | Alta | Médio | Ativação online + conteúdo atualizado; aceitar perda residual |
| R9 | Custo e burocracia do Windows: certificado de assinatura, SmartScreen | Certa | Baixo-médio | Tratar no M6 (spike S5); no beta do M4, builds não assinados com instruções aos testadores |
| R10 | Responsabilidade legal dos módulos de norma | Baixa | Alto | Avisos, termos de uso, revisão jurídica |
| R11 | Pagamentos/notas fiscais no Brasil e exterior | Média | Médio | Escolher provedor cedo; falar com contador |
| R12 | Formato de arquivo mudar e quebrar projetos de usuários | Média | Alto | `schemaVersion` + migrações testadas desde o primeiro dia |
| R13 | Falta de experiência prévia com código de geometria | Alta | Alto | Documentação de geometria detalhada; spikes pequenos e escritos para aprender; bibliotecas maduras |
| R14 | Nome do produto conflita com marca registrada (INPI) | Média | Alto | Pesquisar nome/domínio/INPI antes da landing e do logotipo (Fase 4) |
| R15 | Uso de marcas de terceiros (AutoCAD, DWG, SketchUp) em material de divulgação | Média | Médio | Usar só de forma descritiva ("importa DXF", "compatível com arquivos SketchUp"); sem logos; revisão jurídica no M6 |
| R16 | Validação só após lançamento: sem telemetria até o M6, dados de uso são qualitativos | Alta | Médio | Beta fechado no M4 com entrevistas; telemetria opt-in só depois, com lista de eventos permitidos |
| R17 | Viewport realista (WebGPU) pesado em GPU integrada: a compilação dos shaders travava a janela por dezenas de segundos no Windows (M7) | Alta | Alto | Shaders compilados antes (`compileAsync`), qualidade automática média em GPU integrada, cache de formas de árvore e de texturas, nível de detalhe ao vivo, queda para o viewport de trabalho; tempos medidos no doc 14 |
| R18 | Biblioteca de conteúdo embutida aumenta o repositório (cerca de 122 MiB em ativos binários) e o instalador; cada atualização de ativo cresce o histórico do git (M8) | Certa | Médio | Ativos quantizados e em WebP; refazer do cache só quando a fonte mudar (lock de MD5); se passar de 200 MiB, mover os binários para Git LFS ou para pacotes de conteúdo baixados à parte (M6, com consentimento e manifesto assinado, SEC-25) |

## Spikes [PROPOSTO]

Testes descartáveis (código jogado fora ou isolado em `spikes/`, fora do produto) para responder uma pergunta cada. Cada um termina em **ADR** (decisão registrada). Tempo máximo sugerido por spike para não virar projeto.

| Spike | Pergunta | Sucesso | Tempo máx. sugerido |
|---|---|---|---|
| ~~**S1** Render 2D~~ (eliminado, ADR-039) | Qual tecnologia aguenta 50 mil segmentos com pan/zoom fluido, espessura constante, hachuras, texto e seleção? Konva vs Three ortográfico vs PixiJS | 60 fps em máquina de referência com 50 mil segmentos e texto (reduzido pela ADR-038: só Konva vs Three; hachura e seleção no produto) | Até 2 horas |
| **S2** Núcleo geométrico | Paredes com junções e aberturas (Clipper2 + Manifold) geram planta, corte e elevação derivados e coerentes? Manifold fatia/projeta como esperado? Linhas ocultas viáveis? | Paredes L e T + uma porta geram planta e corte coerentes (reduzido pela ADR-038; junção X, elevação e linhas ocultas no produto) | Até meio dia |
| **S3** Push/pull | Estrutura half-edge simples permite empurrar/puxar faces planas com mesclagem de coplanares? | Operações básicas estáveis em 20 casos de teste | 1 a 2 semanas |
| **S4** DXF | Qual biblioteca lê e escreve DXF com arquivos reais? Ida e volta com AutoCAD abre sem erro? | Os 4 arquivos reais do corpus (doc 13) abrem; exportação abre sem alertas no AutoCAD | 1 semana |
| **S5** Casca desktop comercial (adiado para o M6) | Electron empacotado, assinado, atualizando, com ativação de licença e janela offline. A casca básica e segura entra no M0-B6 | Instalador assina e atualiza; licença bloqueia/libera corretamente | 1 semana |
| **S6** SKP | O OpenSKP lê os arquivos .skp reais do autor e grava um .skp que abre no SketchUp? (ADR-040) | Os 5 arquivos reais do corpus (doc 13) importados com malha, materiais e unidade; um .skp gravado abre no SketchUp; tempo e memória medidos | Até 2 horas (M0-A4) |

**Decisão do autor:** nenhum spike roda antes do produto (ADR-042): o S1 foi eliminado (ADR-039), o **S2** também (risco de junções e cortes coberto por testes no M2.2 e no M3.1) e o S6 virou um teste rápido feito em 2026-12-21. **S3 (push/pull)** vira mini-spike no início do `M2.8` e **S4 (DXF)** no início do `M1.6`. S6 no M0 como teste curto (M0-A4), com SKP no MVP (ADR-037); S5 no M6.

Ordem: S4 (M1), S3 (M2), S6 (implementação no M4.11), S5 (M6). Plano completo em [12-implementation-plan.md](12-implementation-plan.md).

## Perguntas ainda abertas [ABERTO]

1. Nome do produto e extensão do arquivo.
2. **(Adiadas para o M6)** Provedor de pagamento e nota fiscal; stack do backend e hospedagem; preço e política comercial.
5. Tema padrão (claro/escuro) e identidade visual (Fase 4).
6. Máquina de referência para metas de desempenho.
