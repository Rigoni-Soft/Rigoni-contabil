# ADR 0017 — Uma busca compartilhada, com fontes por módulo e sempre com a sessão do usuário

**Status:** aceita (2026-11-27) — mapa #343; atualizada em 2026-12-07 (ver Atualização)

## Contexto

Existem buscas separadas (Cliente por termo na home, no SN e no RH; filtros de ação e alvo da auditoria; Cliente por CNPJ
da Recepção) com escape de filtro duplicado e divergente, e nenhuma ignora acento. A arquitetura cita um `busca.md` que
não existe. O ADM precisa achar Setores, pessoas e Clientes numa caixa só, com uma ou várias palavras.

## Decisão

- **Um módulo `busca`**, com o **motor** (normaliza sem acento nem caixa, divide em palavras, cada palavra casa com algum
  campo, escapa os curingas digitados, limita e agrupa por tipo, tamanho mínimo do termo) e as **fontes**, que cada módulo
  dono do dado declara por porta e o `main` registra. O módulo `busca` não lê tabela de outro módulo nem importa outro
  módulo (`arquitetura.md` §3.11).
- **Sempre com a sessão do usuário** (RLS), nunca service role.
- **Sem acento no banco** pela extensão `unaccent`; sem coluna normalizada por enquanto.
- **Toda busca do sistema usa o módulo**, as existentes (migradas) e as futuras; é regra permanente no checklist de PR.
- Contrato escrito em `docs/contratos/busca.md`.

## Alternativa descartada

Uma busca por feature, cada uma com o seu filtro: já gerou três implementações com escape divergente e não ignora acento.

## Consequências

- A busca de Cliente da home, do SN e do RH e os filtros da auditoria migram para o módulo; `BuscarClientes` deixa de
  existir como caso de uso raso quando a fonte de Clientes passar para o módulo.
- `unaccent` entra numa migration; com o crescimento, a coluna normalizada com índice fica como saída.

## Atualização (2026-12-07, #404)

- O preparo do termo (sem acento nem caixa, divisão em palavras, escape dos curingas) fica em `shared/kernel`, porque
  módulos não se importam e quem filtra a própria lista também precisa dele. O módulo `busca` fica com o tamanho mínimo,
  o limite e o agrupamento por tipo.
- O filtro de uma lista (os da auditoria) usa `padroesDaBusca` no repositório do módulo, sem passar pelo `Buscar` e sem
  tamanho mínimo.
- `sem_acento` e os campos de busca são `STABLE` e sem `SET search_path`, para o Postgres os expandir em linha. Assim
  `sem_acento` não serve a índice: a coluna normalizada, quando vier, pede função própria.
