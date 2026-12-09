# Contrato: Busca

Há uma só busca no sistema (`docs/adr/0017`). Toda procura por texto digitado usa este contrato; o filtro de uma lista
por Setor, Papel ou situação não é busca.

## Peças

| Peça | Onde | Papel |
|---|---|---|
| `padroesDaBusca(termo)` | `shared/kernel/busca.ts` | Termo digitado vira um padrão por palavra: sem acento, em minúsculas, com traço, apóstrofo e aspas tipográficos trocados pelos simples (como o `unaccent`) e com os curingas escapados. A equivalência com o `unaccent` é parcial (ver Limite). |
| `FonteDeBuscaPort` | `shared/kernel/busca.ts` | Porta que o módulo dono do dado implementa. |
| `Buscar` (`BuscarPort`) | `modules/busca` | Motor: termo mínimo, consulta às fontes, limite e agrupamento por tipo. |
| `makeBuscar()` | `main/busca.factory.ts` | Registro das fontes. |
| `public.sem_acento(text)` | migration | Tira o acento do lado do banco (extensão `unaccent`). |

O contrato fica em `shared` porque módulos não se importam (`arquitetura.md` §3.11): o módulo `busca` não lê tabela nem
importa outro módulo.

## Limite

O banco passa o alvo pelo `unaccent`; o termo digitado só perde os acentos e troca traços, apóstrofos e aspas curvos.
Outros caracteres que o `unaccent` converte (como `ø`, `ß`, `æ`, `…`, `«»`, `×`, `½`, `©`, `„`, `″`) não casam quando
digitados como estão no alvo.

## Motor

`execute(termo)` devolve `Result<GrupoDaBusca[]>`.

- Termo com menos de 3 caracteres (contados sem os acentos e sem os espaços das pontas) devolve lista vazia, sem
  consultar fonte alguma.
- Cada grupo é `{ tipo, itens, temMais }`, na ordem de registro das fontes; tipo sem resultado não aparece.
- Termo com mais de 80 caracteres (`TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA`) é recusado com `ValidationError`.
- Até 20 itens por tipo. `temMais: true` quando houve corte: a tela avisa para refinar o termo (ex.: "Há mais resultados.
  Digite o nome completo.").
- Falha de uma fonte é falha da busca: não há resultado parcial.

## Fonte

```ts
interface FonteDeBuscaPort {
  readonly tipo: string;
  buscar(consulta: { padroes: readonly string[]; limite: number }): Promise<Result<ItemDaBusca[]>>;
}
```

- O item é `{ id, titulo, subtitulo?, dados? }`; `dados` leva o que a tela precisa para montar o detalhe (na fonte de
  pessoas, `setor` e `papel`).
- Fontes registradas: `pessoa` (`SupabasePessoasFonteDeBusca`, módulo `usuarios`, por nome).
- Implementada na `infra` do módulo dono do dado e registrada em `makeBuscar()`.
- **Sempre com a sessão do usuário** (RLS), nunca service role.
- Respeita `limite` (o motor pede um a mais para saber se houve corte) e ordena o que devolve.
- Cada padrão precisa casar: um filtro `imatch` por padrão, encadeados. `imatch` e não `ilike`, porque o PostgREST troca
  `*` por `%` no `like` e o escape não teria como valer.
- A coluna comparada é um campo calculado que junta, separados por espaço, os campos pesquisáveis já passados por
  `sem_acento`. Assim cada palavra casa com algum campo, sem montar `or` à mão:

```sql
CREATE FUNCTION public.busca_texto(public.tabela) RETURNS text
    LANGUAGE sql STABLE
    AS $$ select public.sem_acento(concat_ws(' ', $1.campo_a, $1.campo_b)) $$;
```

Sem `SET search_path`: com ele o Postgres não expande a função em linha e a chama a cada linha lida (na auditoria, com
100 mil linhas no banco local, o filtro levava mais que o dobro). Por isso o corpo qualifica o esquema de tudo que usa e a função
não é `SECURITY DEFINER`.

```ts
for (const padrao of padroes) consulta = consulta.filter("busca_texto", "imatch", padrao);
```

## Filtro de uma lista

Quem só filtra a própria lista por um texto (sem agrupar por tipo) não passa pelo `Buscar`: usa `padroesDaBusca` no
repositório do módulo, com o mesmo `imatch` sobre um campo calculado. Não há termo mínimo nesse caso.

## Consulta de pessoas (telas de pessoas)

`listarPessoasAction(input)`, com a sessão do usuário. Só o ADM (Líder e Funcionário) e o Admin; os demais recebem
`FORBIDDEN`.

```ts
input: { setor?: string; situacao?: "ativo" | "desativado"; termo?: string }
data: Array<{
  id: string; nome: string; email: string; papel: string; setor: string; // slug
  desativado: boolean; desativacaoPendente: boolean;
  precisaTrocarSenha: boolean; avatarAtualizadoEm: string | null;
  acoes: Array<"promover" | "rebaixar" | "desativar" | "reativar" | "mover">; // pela matriz, sobre o ator
}>
```

O termo é filtro da própria lista (sem tamanho mínimo, no máximo 80) e casa pelo mesmo campo calculado da fonte
`pessoa`. O rótulo do Setor (inclusive inativo) a tela resolve pelo `slug`, com `rotulos` de `ListarSetores`.

## Busca de ator (feed de auditoria)

`buscarAtoresAction({ termo })` devolve `{ atores, temMais }`. Só o Admin. Com `temMais`, o campo avisa: "Há mais
resultados. Digite o nome completo."
