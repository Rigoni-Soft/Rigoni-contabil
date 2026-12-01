@AGENTS.md

## Agent skills

### Issue tracker

Issues e specs vivem como GitHub issues neste repositório (Rigoni-Soft/Rigoni-contabil). Ver `docs/agents/issue-tracker.md`.

### Triage labels

Rótulos padrão do `triage` (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; categorias `bug` e `enhancement`). Ver `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` na raiz + `docs/adr/`. Ver `docs/agents/domain.md`.

## UI

Ao construir ou alterar UI, use `design-taste-frontend` (direção visual) junto com `impeccable` (contrato e auditoria), shadcn/ui (base) e React Bits (efeitos animados, só quando a direção pedir), sempre dentro do Atomic Design e da arquitetura de frontend. Regras e ordem de decisão em `docs/arquitetura.md`, seção 4.4.1.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
