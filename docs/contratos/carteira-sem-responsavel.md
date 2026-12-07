# Contrato: Carteira sem Responsável por Setor

"Cliente sem Responsável" é a ausência do vínculo Cliente–Setor–Responsável (`cliente_responsaveis`); não há tabela,
flag nem backfill. A regra vive em `clientes_sem_responsavel(setor)`, no banco: Setor ativo que tem Responsável (fora
Administrativo, Societário e a recepção) e, no Simples Nacional, só Regime SN ou MEI.

## Leitura

`makeCarteiraSemResponsavel()` (`CarteiraSemResponsavelPort`), em Server Components, com a sessão do usuário. Não há
Server Action: card, lista e faixa são carregados no servidor.

| Método | Devolve | Quem |
|---|---|---|
| `contar(setor)` | `number` | Líder do Setor e Admin |
| `listarPagina(setor, pagina)` | `{ linhas, pagina, totalDePaginas, total }` | Líder do Setor e Admin |
| `setoresDoCliente(clienteId)` | `string[]` (slugs) | Líder (só o dele) e Admin (todos) |

`linhas`: `{ clienteId, empresa, cnpj, semResponsavelDesde: string | null, retiradoPor: string | null }`, ordenadas
por empresa. A página tem `TAMANHO_DA_PAGINA` (500) linhas, o mesmo teto do lote; número fora do intervalo é trazido
para dentro dele.

`semResponsavelDesde` e `retiradoPor` (nome, nunca o id) saem do Registro de auditoria `cliente.remover-responsavel`
mais recente daquele CNPJ naquele Setor; ficam `null` para quem nunca teve Responsável.

Os demais recebem `FORBIDDEN` (em `setoresDoCliente`, Líder e Funcionário não recebem Setor alheio).
