# @grafita/core

Modelo BIM, comandos invertíveis, histórico e eventos. TypeScript puro: não importa react, three, konva, electron nem DOM (CLAUDE.md, regra 1).

## API

- `createModel(project)`: modelo imutável com projeto, níveis e elementos.
- Comandos: `addLevel`, `removeLevel`, `updateLevel`, `addElement`, `removeElement`, `setElementProps`, `transaction`. Cada `apply` devolve o novo modelo, o que mudou (`ChangeSet`) e o comando inverso.
- `createDocument(model, { registry })`: desfazer, refazer e assinatura de mudanças.
- `createDefinitionRegistry([...])`: tipos de elemento registrados (schema Zod), sem `switch` por tipo.
- Unidades em milímetros, `TOLERANCE_MM = 0.01`, vetores imutáveis, IDs com marca, `Result`.

## Exemplo

```ts
const registry = createDefinitionRegistry([wallDefinition]);
if (!registry.ok) throw new Error("duplicate kind");
const doc = createDocument(createModel({ id: newProjectId(), name: "Casa" }), { registry: registry.value });
doc.execute(addLevel({ id: newLevelId(), name: "Térreo", elevation: mm(0) }));
doc.undo();
```
