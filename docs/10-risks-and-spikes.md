# 10 - Riscos e spikes

## Riscos [ordenados por impacto no sucesso do projeto]

| # | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | **Escopo grande para um desenvolvedor**, agravado por lançar MVP + V1 juntos sem sinal de demanda antes | Alta | Muito alto | Marcos internos (M0-M5), beta fechado em M4, cortar V1 antes de cortar qualidade do MVP |
| R2 | Geometria: paredes com junções/aberturas, vistas derivadas (cortes, elevações com linhas ocultas) | Alta | Muito alto | Spike S2 antes de qualquer outra coisa; usar Manifold/Clipper2; aceitar limitações iniciais |
| R3 | Push/pull e modelagem livre integrados ao modelo BIM | Média | Alto | Spike S3; escopo reduzido no MVP |
| R4 | Render 2D não aguenta desenhos densos | Média | Alto | Spike S1; lista de primitivas independente do renderer |
| R5 | Fidelidade de DXF (cotas, hachuras, blocos) | Média | Médio | Corpus de arquivos reais; importar como base, não prometer conversão perfeita |
| R6 | SKP: licença do SDK, SDK nativo, versões | Média | Médio | Spike S6 na V1; rota alternativa por glTF/OBJ |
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

## Spikes [PROPOSTO]

Testes descartáveis (código jogado fora ou isolado em `spikes/`, fora do produto) para responder uma pergunta cada. Cada um termina em **ADR** (decisão registrada). Tempo máximo sugerido por spike para não virar projeto.

| Spike | Pergunta | Sucesso | Tempo máx. sugerido |
|---|---|---|---|
| **S1** Render 2D | Qual tecnologia aguenta 50 mil segmentos com pan/zoom fluido, espessura constante, hachuras, texto e seleção? Konva vs Three ortográfico vs PixiJS | 60 fps em máquina de referência; seleção/snap viáveis | 1 semana |
| **S2** Núcleo geométrico | Paredes com junções e aberturas (Clipper2 + Manifold) geram planta, corte e elevação derivados e coerentes? Manifold fatia/projeta como esperado? Linhas ocultas viáveis? | Casa simples gera planta + corte + elevação corretos a partir de um modelo paramétrico | 2 semanas |
| **S3** Push/pull | Estrutura half-edge simples permite empurrar/puxar faces planas com mesclagem de coplanares? | Operações básicas estáveis em 20 casos de teste | 1 a 2 semanas |
| **S4** DXF | Qual biblioteca lê e escreve DXF com arquivos reais? Ida e volta com AutoCAD abre sem erro? | 10 arquivos reais abrem; exportação abre sem alertas no AutoCAD | 1 semana |
| **S5** Casca desktop comercial (adiado para o M6) | Electron empacotado, assinado, atualizando, com ativação de licença e janela offline. A casca básica e segura entra no M0-B6 | Instalador assina e atualiza; licença bloqueia/libera corretamente | 1 semana |
| **S6** SKP | O SDK roda como processo auxiliar e lê/grava componentes e materiais? Termos permitem? | Importa um modelo real do 3D Warehouse (malha, materiais, unidade); termos de redistribuição confirmados. Exportação fica para a V1 | Até meio dia, prioridade baixa (ADR-036) |

**Decisão do autor:** antes do produto rodam só **S2 e S1** (`M0-A1`, `M0-A2`). **S3 (push/pull)** vira mini-spike no início do `M2.8` e **S4 (DXF)** no início do `M1.6`. S6 na V1; S5 no M6.

Ordem: **S2 -> S1**, depois S4 (M1), S3 (M2), S6 (M5), S5 (M6). S2 e S1 decidem o resto da arquitetura. Plano completo em [12-implementation-plan.md](12-implementation-plan.md).

## Perguntas ainda abertas [ABERTO]

1. Nome do produto e extensão do arquivo.
2. **(Adiadas para o M6)** Provedor de pagamento e nota fiscal; stack do backend e hospedagem; preço e política comercial.
5. Tema padrão (claro/escuro) e identidade visual (Fase 4).
6. Máquina de referência para metas de desempenho.
