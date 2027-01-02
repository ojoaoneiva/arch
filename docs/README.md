# Documentação

Escrita para ser consultada durante o desenvolvimento: curta, orientada a decisões. Cada ponto tem um status:

- **[DECIDIDO]** aprovado, só muda via registro em [decisions.md](decisions.md).
- **[PROPOSTO]** recomendação minha, aguardando confirmação.
- **[HIPÓTESE]** premissa de negócio ou técnica ainda não validada.
- **[ABERTO]** falta decidir (geralmente depende de um spike).
- **[VERIFICAR]** informação factual (norma, licença, preço) que deve ser confirmada na fonte antes de ser usada.

Idioma: conteúdo em português do Brasil, com termos técnicos em inglês entre parênteses. Nomes de arquivos, código e commits em inglês.

## Ordem de leitura

| # | Documento | Conteúdo |
|---|---|---|
| 00 | [glossary.md](00-glossary.md) | Termos PT-BR / EN / nome no código |
| 01 | [product.md](01-product.md) | Visão, público, mercado, negócio |
| 02 | [features-roadmap.md](02-features-roadmap.md) | Funcionalidades, MVP/V1/V2/futuro, dependências |
| 03 | [architecture.md](03-architecture.md) | Camadas, pacotes, desktop, backend, i18n, segurança |
| 04 | [bim-data-model.md](04-bim-data-model.md) | Modelo BIM, comandos, versões, formato de arquivo |
| 05 | [geometry-and-rendering.md](05-geometry-and-rendering.md) | Bibliotecas, geometria, vistas 2D derivadas, licenças |
| 06 | [integrations.md](06-integrations.md) | DXF, DWG, SketchUp, PDF, imagens, IFC |
| 07 | [domain.md](07-domain.md) | Documentação técnica, projeto executivo de referência (M12), normas, marcenaria, quantitativos, biblioteca |
| 08 | [ux-ui.md](08-ux-ui.md) | Princípios de UX, design system |
| 09 | [quality-and-standards.md](09-quality-and-standards.md) | Qualidade de código, testes, CI, definição de pronto |
| 10 | [risks-and-spikes.md](10-risks-and-spikes.md) | Riscos e testes técnicos antes de implementar |
| 11 | [security-and-privacy.md](11-security-and-privacy.md) | **Regras obrigatórias de segurança e privacidade (SEC-xx)**, LGPD |
| 12 | [implementation-plan.md](12-implementation-plan.md) | Ordem de implementação e subentregas (M0 a M13; o M6 é o último) |
| 13 | [schedule.md](13-schedule.md) | Cronograma por dia: MVP e V1, data prevista e real, registro de ritmo |
| 14 | [visualization-3d.md](14-visualization-3d.md) | M7, M8, M10 e M11: diagnóstico do 3D, dois motores, navegação, ambiente, materiais, biblioteca de conteúdo, render, desempenho, maquete de papel, estilo Branco, pavimento isolado, Padrão cinza, Brutalista, Jardim, Monocromático, Preto e branco, Suave, Sálvia, cena de fim de tarde, luz artificial, água |
| - | [decisions.md](decisions.md) | Registro de decisões (ADR) |
