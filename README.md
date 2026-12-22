# Arch (nome provisório)

Software de CAD/BIM para arquitetura, simples e rápido, pensado para autônomos e escritórios pequenos que acham o BIM tradicional complicado. Aplicativo desktop instalável (Windows primeiro), que funciona offline, em português do Brasil no início e preparado para outros idiomas e países.

Status: **M0 concluído** (fundação e esqueleto andante). Próximo: M1, desenho 2D e arquivos.

## Por onde começar

- Instruções permanentes de desenvolvimento: [CLAUDE.md](CLAUDE.md)
- Índice e ordem de leitura: [docs/README.md](docs/README.md)
- Decisões já tomadas: [docs/decisions.md](docs/decisions.md)

## Rodar localmente

Requisitos: Node 24 e pnpm 10.

```
pnpm install
pnpm dev
```

Abre o app em modo de desenvolvimento. Para fechar, feche a janela ou use Ctrl+C no terminal.

Testar antes de um PR: `pnpm verify:pr` (tipos, lint, testes, benchmarks, E2E e licenças).
