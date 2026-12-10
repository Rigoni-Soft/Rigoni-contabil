# Contrato: módulo `fichas` (Ficha de abertura em rascunho, envio e linha do tempo)

O módulo `fichas` é dono da Ficha (`docs/adr/0020`, `docs/adr/0027`). Esta primeira fatia cobre a **abertura**: criar,
salvar passo a passo, enviar e consultar. O `clientes` não ganha caso de uso de Ficha, e o Cliente só nasce na conclusão
(tickets seguintes).

## Autorização

Toda decisão vem de `pode(ator, ação)` (`shared/kernel/acesso-ao-cliente.ts`, ADR 0026), no caso de uso, e se repete no
banco por `pode_acao_da_ficha`:

| Caso de uso | Ação da política | Quem |
|---|---|---|
| `CriarFichaDeAbertura` | `criar_ficha_de_abertura` | Admin, ADM |
| `SalvarPassoDaFicha`, `EnviarFicha`, `ConsultarCep` | `preencher_ficha` | Admin, ADM, Societário |
| `SalvarPassoDaFicha` no passo `valores` | `ver_valores_da_ficha` | Admin, ADM |
| `ListarFichas`, `ObterFicha` | `ver_ficha` | Admin, ADM, Societário |

Recepção e os Setores Simples Nacional, Tributário, RH e demais não leem nem escrevem Ficha. O rascunho do passo
`valores` só o Admin e o ADM leem (RLS por linha de `ficha_passos`).

## Banco

| Objeto | Papel |
|---|---|
| `fichas` | tipo, estado, autor, datas e a cópia futura do catálogo de providências. |
| `ficha_passos` | um registro por passo (`empresa`, `endereco`, `atividade`, `imovel`, `contatos`, `socios`, `valores`, `documentos`), `dados` em JSON. O rascunho não exige nada. |
| `ficha_linha_do_tempo` | evento, ator (id e nome), motivo e data de cada transição. |
| `criar_ficha`, `salvar_passo_da_ficha`, `enviar_ficha` | Únicas escritas. Conferem a política, o estado e os mínimos, e gravam a linha do tempo e o Registro de auditoria (`ficha.criada`, `ficha.enviada`) na mesma transação. |

As três tabelas só têm `SELECT` para `authenticated`; `anon` não tem acesso a nada.

Códigos de erro das RPCs, traduzidos pelo repositório: `42501` (Forbidden), `P0002` (NotFound), `55000` (a Ficha não está
em rascunho: Conflict) e `23514` (faltam os mínimos de envio: Validation).

## Estados e mínimos

Rascunho → enviada. Os demais estados já existem na tabela e entram nos tickets seguintes. **Enviar a abertura exige só**
o nome (a primeira das três opções de razão social), a data e o Regime; o rascunho e os outros passos não exigem nada.

## Portas de saída

| Porta | Adaptador | Situação |
|---|---|---|
| `FichaRepository` | `SupabaseFichaRepository` | Ativo. |
| `ConsultorDeCepPort` | `ConsultorDeCepHttpGateway` (BrasilAPI, reserva ViaCEP) | Ativo. Falha vira `ServicoExternoError`, e a tela deixa preencher à mão; CEP inexistente vira `NotFoundError`. |
| `NotificadorPort` | `NotificadorNuloGateway` | Não faz nada até o módulo `notificacoes` implementá-la. |
| `AplicadorDeFichaNoClientePort`, `LeitorDoClientePort` | nenhum ainda | Só declaradas; a conclusão da Ficha as usa. |

## Server Actions

Em `modules/fichas/presentation/view-models/fichas/fichas.actions.ts`, cada uma valida a entrada com Zod
(`fichas.schema.ts`), exige sessão (no caso de uso) e devolve `ActionResult`.

| Action | Entrada | Saída (`data`) |
|---|---|---|
| `criarFichaDeAberturaAction()` | nenhuma | `{ id }` |
| `salvarPassoDaFichaAction({ fichaId, passo, dados })` | `passo` é um dos oito; `dados` segue o schema do passo (tudo opcional) | `{ pendenciasParaEnviar: string[] }` |
| `enviarFichaAction({ fichaId })` | | `null` |
| `listarFichasAction({ tipo?, estado? })` | | `FichaResumoDto[]` (id, tipo, estado, nome, datas) |
| `obterFichaAction({ fichaId })` | | `FichaDto` (passos, pendências para enviar, linha do tempo) |
| `consultarCepAction({ cep })` | `00000-000` ou `00000000` | `{ cep, logradouro, bairro, cidade, uf }` |

Erros: `VALIDATION_ERROR` (entrada ou mínimos), `FORBIDDEN`, `NOT_FOUND`, `CONFLICT` (Ficha já enviada),
`EXTERNAL_SERVICE_ERROR` (CEP fora do ar) e `PERSISTENCIA_ERROR`.
