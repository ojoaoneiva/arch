# 03 - Arquitetura

## Princípios [DECIDIDO]

1. **O modelo BIM é a fonte da verdade**, independente de React, Three.js, Konva e Electron. Nenhuma biblioteca de render guarda geometria arquitetônica.
2. **Toda alteração passa por um comando** (desfazer/refazer, versões, auditoria, futuras sincronizações).
3. **Vistas são consultas**: plantas, cortes, elevações e 3D são derivados do modelo, nunca editados como cópias.
4. **Local-first**: o projeto vive em arquivo no computador do usuário. O servidor cuida só de conta, licença, pagamento e conteúdo.
5. **Sem texto fixo na interface**: tudo passa por i18n desde o primeiro componente.
6. **Reusar bibliotecas** em vez de reinventar (ver [05](05-geometry-and-rendering.md)).

## Camadas e pacotes [PROPOSTO]

Monorepo com pnpm workspaces (a instalar na Fase 5).

```
apps/
  desktop/     Electron: processo principal (arquivos, licença, atualização, processos auxiliares) + interface React
  api/         Backend pequeno: conta, licença, pagamento, entrega de conteúdo
  landing/     Landing page e checkout
packages/
  core/        Modelo BIM, comandos, histórico, serialização, migrações. TypeScript puro.
  store/       Arquivo .grafita (SQLite): cópia de trabalho, salvar atômico, backups, recuperação, versões. Node/Electron; depende só de core.
  geometry/    Operações geométricas (2D/3D) sobre bibliotecas. Funções puras, roda em worker.
  views/       Gera desenhos 2D (planta, corte, elevação) a partir do modelo -> lista de primitivas de desenho
  render2d/    Desenha primitivas 2D na tela (Three.js ortográfico, ADR-039)
  render3d/    Three.js: cena, câmeras, seleção
  interop/     DXF, PDF, glTF/OBJ, (SKP via processo auxiliar)
  rules/       Pacotes de regras/normas e motor de fichas contextuais
  i18n/        Catálogos, formatação de unidades/moedas/datas
  ui/          Design system (Tailwind + shadcn/ui + Lucide)
docs/
```

### Regras de dependência (impostas por lint) [PROPOSTO]

```
core  <-  geometry  <-  views  <-  render2d
                    <-  render3d
core  <-  interop, rules, store
ui, apps  podem depender de tudo; ninguém depende de apps
core NÃO importa: react, three, konva, electron, DOM
```

Ferramenta sugerida: `dependency-cruiser` ou regras do ESLint no CI.

### Estado [PROPOSTO]

- Modelo BIM vive em `core`, fora do Zustand.
- Zustand guarda só **estado de interface**: ferramenta ativa, seleção, viewport, painéis.
- A interface assina mudanças do modelo por um adaptador (eventos por elemento alterado).
- Dados derivados (malhas, contornos, desenhos 2D) são calculados por `geometry`/`views`, com cache e invalidação incremental por elemento. Cálculo pesado vai para Web Workers.

### Fluxo de uma edição

```
Ferramenta (UI) -> Command -> core aplica ao modelo -> evento "elementos alterados"
   -> geometry/views recalculam só o afetado (worker) -> render2d/render3d atualizam
```

## Plataforma desktop [DECIDIDO a direção; detalhes PROPOSTOS]

- Electron, Windows 10/11 em x64. Código web-first, com interface `PlatformServices` (arquivos, diálogos, licença, atualização) com implementação Electron e implementação navegador (para desenvolver e, no futuro, uma demo web).
- Processos auxiliares nativos (SKP SDK, conversões) rodam **fora** do processo principal, comunicando por entrada/saída padrão ou arquivos temporários. Isso isola falhas e licenças.
- Auto-update com `electron-updater` (a confirmar), pacotes assinados. Certificado de assinatura de código: custo anual.
- Cópia de trabalho + salvamento atômico + backups rotativos + recuperação após falha (ver [04](04-bim-data-model.md)).
- Nunca depender de internet para abrir, editar e exportar.

## Extensibilidade por registro [PROPOSTO]

Para o código escalar sem virar uma pilha de `switch`:

- **`ElementDefinition`**: cada tipo de elemento (parede, porta, ambiente, armário...) é um módulo registrado que declara: schema Zod, parâmetros, gerador de geometria 3D, representação 2D, campos de propriedades, campos de tabela, regras de relação. O núcleo só conhece a interface.
- **`Tool`**: cada ferramenta (linha, parede, mover...) implementa uma interface (eventos de ponteiro/teclado, pré-visualização) e **produz comandos**. A interface lê o registro para montar ribbon, atalhos e a barra de comandos. Desde o M0-B8 as ferramentas são máquinas de estado puras em `apps/desktop/src/renderer/editor/tools/`, registradas por id de comando; viram pacote próprio quando houver um segundo consumidor.
- **`GraphicStyle` e `RulePack`** são dados, não código.
- Regras de qualidade: [09](09-quality-and-standards.md). Regras de segurança: [11](11-security-and-privacy.md).

## Backend e licenciamento [PROPOSTO, stack ABERTA; implementação adiada para o M6]

**Até o M5 o app não tem contas, rede nem telemetria.** Existe apenas a interface `LicenseService` com implementação "sempre liberado", para que o M6 encaixe sem retrabalho. As decisões de pagamento, hospedagem e preço são tomadas no M6, depois de o produto funcionar.

Responsabilidades mínimas (no M6):

1. Contas e autenticação.
2. Assinatura e webhooks do provedor de pagamento.
3. **Licença**: ativação vinculada a conta e máquina (limite de dispositivos), checagem periódica; o app continua funcionando offline por uma janela de tolerância (sugestão: 14 dias).
4. Entrega de pacotes de conteúdo (biblioteca, regras de normas) e feed de atualização.

Stack: Node/TypeScript. NestJS é adequado, mas pode ser mais do que o necessário para esse escopo; alternativa: Fastify + Postgres gerenciado. [ABERTO, ADR após M1]. PostgreSQL continua sendo a escolha de banco.

Anti-pirataria: aceita-se que nenhuma proteção é total. Estratégia: ativação online, e valor que só existe online (conteúdo e normas atualizados).

## Internacionalização [DECIDIDO a separação de conceitos]

Cinco conceitos **independentes**, todos configuráveis por projeto:

| Conceito | Exemplos | Onde |
|---|---|---|
| Idioma da interface | pt-BR, en, es | Preferência do usuário |
| Idioma dos documentos | Texto de pranchas e legendas | Projeto |
| Sistema de unidades | metros/centímetros/milímetros; pés/polegadas | Projeto |
| Moeda e formato numérico | BRL, USD; vírgula/ponto | Projeto/região |
| Jurisdição regulatória | BR, depois outros (pacote de regras) | Projeto |

Regras:
- Chaves de tradução em inglês, mensagens no formato ICU (plural, gênero). Biblioteca candidata: i18next (MIT) [VERIFICAR].
- Layouts toleram texto 30% maior. Nada de concatenar strings.
- O MVP entrega **só pt-BR**, mas com o mecanismo completo; novos idiomas = novo arquivo de catálogo.
- O MVP exibe unidades **métricas** (mm, cm, m); pés e polegadas entram quando houver jurisdição/idioma que exija (V2). Internamente nada muda (milímetros).
- Unidades internas ficam fixas (ver [04](04-bim-data-model.md)); conversão só na exibição.
- Bibliotecas e templates têm metadados de região/idioma; pacotes de regras são por jurisdição.

## Segurança e privacidade (resumo; regras obrigatórias em [11](11-security-and-privacy.md))

- Projetos ficam locais: o servidor não recebe os desenhos do usuário. Isso simplifica muito a LGPD.
- Dados no servidor (M6): conta, e-mail, estado da assinatura, identificador de máquina da licença. Pagamento fica com o provedor (sem dados de cartão no nosso sistema).
- Telemetria e relatórios de erro: **opt-in**.
