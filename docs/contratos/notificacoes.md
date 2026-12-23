# Contrato: Notificações (o sino)

A **Notificação** é a mensagem pelo sino aos Setores (`docs/adr/0019`); **Aviso** é só a mensagem enviada ao Cliente. O
módulo `notificacoes` é dono do sino: guardar, listar, contar e marcar como vista. Como a Busca (`docs/contratos/busca.md`),
ele não lê tabela de outro módulo nem importa outro módulo (`arquitetura.md` §3.11), e a leitura usa sempre a sessão do
usuário (RLS).

## Peças

| Peça | Onde | Papel |
|---|---|---|
| `notificacoes` | tabela | Antes `avisos_cadastro`; as linhas foram preservadas. Ganhou a coluna `mensagem` (já existia) e o `CHECK` do tipo; `cliente_id` pode ser nulo só nos resumos de lote. |
| `notificar(tipo, cliente, setor, alteração, número, mensagem, destinatário, regime, ficha, dados, ator)` | função de banco, só `service_role` | A **única** regra de "quem recebe", inclusive para os tipos da Ficha: decide pelo tipo (Líder, Responsável do Cliente, Setor, Papel, delegado) e tira quem fez a ação. |
| `notificar_novo_cliente_sn`, `notificar_nova_alteracao`, `notificar_sem_meio_de_envio` | gatilhos e função | Só invocam `notificar`; as três cópias da regra deixaram de existir. |
| `ListarNotificacoes`, `ContarNotificacoesNaoVistas`, `MarcarNotificacaoVista` | `modules/notificacoes/application` | Os três casos do sino, cada um com a autorização (sessão) no caso de uso e uma `makeXxx()` própria em `main/notificacoes.factory.ts`. Não se fundem. |
| `FonteDeNotificacaoPort` | `shared/kernel/notificacoes.ts` | Contrato que o módulo dono do evento implementa: os `tipos` que possui e como `apresentar` o título e o destino do link, dado o ator da sessão. |
| `FonteDeNotificacaoDeCliente`, `FonteDeNotificacaoDeAtendimento` | `infra/gateways` de `clientes` e `atendimento` | As fontes atuais; o `main` as registra. |

## Quem recebe, por tipo

| Tipo | Destinatários |
|---|---|
| `novo_cliente` | Líder ativo de cada Setor ativo fora a Recepção, inclusive os criados depois pelo ADM; dos Setores de Regime, só o do Regime do Cliente. |
| `nova_alteracao`, `sem_meio_de_envio` | Líder ativo e Responsável ativo do Cliente no setor informado. |
| `responsavel_atribuido` | Responsável ativo do Cliente no setor. |
| `responsavel_retirado` | Líder ativo do setor. |
| `resumo_de_atribuicao`, `resumo_de_retirada` | O destinatário informado (resumo de lote, sem Cliente). Ainda sem quem os gere. |

Tipo fora dessa lista é recusado (`22023`) e pelo `CHECK`. Setor sem Líder ativo, ou usuário desativado, não gera linha. A
função não é executável por `anon` nem por `authenticated`.

## Tipos da Ficha

O `fichas` chama a porta `Notificador` (adapter `NotificadorDeFichaGateway`, em `fichas/infra/gateways`) depois de
cada transição. A função de banco `notificar_ficha(ficha)` lê os eventos da linha do tempo ainda não notificados **de quem a
chama** (a sessão; no link do prospect, sem sessão) e notifica cada um uma única vez, por `notificar`. Se a chamada
falhar, o erro vai para o log e o job diário reenvia o que ficou pendente (atraso de até um dia). Ela é executável por `authenticated` e `service_role`, nunca por `anon`. Quem fez a ação não recebe a própria
notificação; usuário desativado ou banido também não.

| Tipo | Destinatários |
|---|---|
| `formulario_link_gerado`, `formulario_enviado_pelo_prospect` | ADM e Admin. |
| `formulario_enviado_ao_adm` | ADM. |
| `formulario_para_confirmar` | Admin e o delegado da confirmação. |
| `formulario_confirmado` | Societário e ADM. |
| `formulario_devolvido` | ADM; também o Admin quando quem devolve é do Societário. |
| `formulario_cancelamento_pedido` | Societário. |
| `formulario_cancelamento_anuido`, `formulario_cancelamento_negado` | ADM e Admin. |

"ADM" e "Societário" são todos os usuários ativos do Setor (não só o Líder); o Admin é o Papel. Delegar, revogar a
delegação, verificar e cancelar direto não notificam.

## Conclusão da Ficha

O `ConcluirFicha` também chama o Notificador; `notificar_ficha` trata o evento `concluida`
(`notificar_conclusao_da_ficha`). Os dados da notificação vão em `notificacoes.dados` (jsonb).

| Ficha concluída | O que acontece | Dados |
|---|---|---|
| Abertura e transferência | Não cria linha: completa os `novo_cliente` já gerados pelo `INSERT` do Cliente (mesmos destinatários). | `origem`, razão social, CNPJ, Regime, data de início, telefone, e-mail e, na transferência, o escritório antigo. |
| Baixa | `cliente_baixado` | Razão social, CNPJ e data de fim. |
| Alteração com troca de Regime | `regime_alterado` (sem troca, nada). | Razão social, CNPJ, Regime anterior e novo. |

`cliente_baixado` e `regime_alterado` vão, em cada Setor ativo menos a Recepção, ao Líder e ao Responsável do Cliente no
Setor (só o Líder, sem Responsável). Quem concluiu e o Admin não recebem.

## Job diário das Fichas

`/api/jobs/fichas-notificacoes` (diário, 11h UTC, `NotificarPendenciasDasFichas`) primeiro reenvia os eventos pendentes e depois notifica, uma vez por marco:

| Tipo | Quando | Destinatários |
|---|---|---|
| `formulario_link_expirado` | O link do prospect venceu e a Ficha segue em rascunho (link revogado não conta). | ADM. |
| `providencia_a_vencer` | Faltam 7 dias ou menos para o prazo de uma providência em aberto. | Líder do Societário. |
| `providencia_vencida` | O prazo passou. | Líder do Societário. |

A marca (`ficha_links.expiracao_notificada_em` e `ficha_notificacoes_de_prazo`) nasce na mesma transação da notificação. A
do prazo inclui a data: se o prazo mudar, os marcos valem de novo. Sem destinatário ativo a marca nasce do mesmo jeito
(sem retroativo, como no Setor sem Líder). A resposta traz `pendentes`, `links`, `prazos` e `falhas`, com status 500
quando `falhas > 0`.

## Textos das notificações de conclusão e de prazo

`novo_cliente` (com os dados da conclusão), `cliente_baixado` e `regime_alterado` são apresentados pela fonte do
`clientes` e levam ao Cliente. `formulario_link_expirado` leva à Ficha e `providencia_a_vencer` / `providencia_vencida`,
ao dashboard do Societário (`/societario/providencias`); os três são da fonte do `fichas`.

## Server Actions do sino

Em `modules/notificacoes/presentation/view-models/sino/notificacoes.actions.ts`:
`listarNotificacoesAction(cursor)`, `contarNotificacoesNaoVistasAction()` e `marcarNotificacaoVistaAction(id)`. Chamam `makeListarNotificacoes`, `makeContarNotificacoesNaoVistas` e `makeMarcarNotificacaoVista`. O contrato de
entrada e saída não mudou; cada item ganhou `titulo` e `href`, calculados pela fonte dona do tipo.

## Lista

30 por página, não vistas primeiro e depois por data decrescente, com cursor `(visto, criadoEm, id)`. Item de tipo sem fonte
registrada aparece com a mensagem, ou "Notificação", e o link do início.
