# Job de lembrete de documento e envio de DAS (#52): ativação e operação

Rota: `GET|POST /api/jobs/lembretes`, agendada em `vercel.json` dez vezes nos dias 01/05/10/15, de
hora em hora das 08h às 17h em São Paulo (`0 11..20 1,5,10,15 * *`). O próprio job confere o dia no
fuso de São Paulo e não faz nada fora desses dias.

## Rodada em lotes

A carteira não cabe numa execução (a função morre aos 300 s no Hobby). Cada execução atende por até
240 s e a seguinte continua de onde parou:

- Quem tem DAS = `pronto` é atendido primeiro.
- Antes de enviar, o Cliente é registrado em `lembretes_atendidos`, por dia e por tarefa (`rodada`:
  aviso e alertas; `das`: a guia). Tarefa já registrada é pulada, o que vale também para disparo
  duplicado ou sobreposto do cron.
- A resposta traz `restantes`. Se for maior que zero depois da execução das 17h, quem sobrou fica
  para o próximo dia de rodada.
- DAS marcado como `pronto` depois de o Cliente ser atendido sai na execução seguinte do mesmo dia,
  sem repetir o aviso. Essa execução parcial não encerra alertas: eles são revistos na próxima
  rodada.
- Quem foi registrado e teve a execução interrompida antes do envio também espera a próxima rodada
  (preferimos não enviar a enviar duas vezes).
- Para reprocessar um dia (por exemplo, depois de corrigir um template), apague as linhas daquele
  `dia` em `lembretes_atendidos` **somente** dos Clientes que não receberam nada.

## Gate de ativação

Mesma regra do encerramento automático ([encerramento-cron.md](./encerramento-cron.md)): `CRON_SECRET` autentica,
mas só `LEMBRETES_AUTOMATICOS=ligada` autoriza executar (desligada responde
`200 { "ativa": false }`). Em `NODE_ENV=production` exige também `MENSAGERIA_MODO=real`: com o
adapter falso o DAS ficaria `enviado` sem o cliente ter recebido.

Antes de ligar em produção:

1. Mensageria real no ar (#68) e os 3 templates do lembrete e do DAS aprovados na Meta (#67). O quarto, `envio_guia_parcelamento_interno`, é do job de parcelamento ([parcelamento-cron.md](./parcelamento-cron.md)).
2. E-mail real. Hoje só existe o adapter falso, e em produção o canal e-mail falha de forma
   explícita (`EnvioEmailIndisponivelGateway`): o DAS não é marcado como enviado e o setor recebe
   alerta, em vez de o adapter falso responder ok. O destino do e-mail é o do Contato do Destino de
   envio do Simples Nacional (não mais `clientes.email`). Destino por e-mail cujo Contato perdeu o
   e-mail deixa de valer, e o Cliente sem Destino válido vira alerta `contato_ausente`.
   **Antes da primeira rodada em produção o Simples Nacional precisa ter cadastrado os Destinos** (o
   lembrete e o DAS não leem mais o contato padrão nem a forma de envio): sem Destino o job só alerta,
   e o Líder e o Responsável recebem o aviso no sino.
3. Painel do Funcionário lendo `alertas_setor` (a tabela e a RLS já existem; a tela não).

## O que o job faz

| Situação do Cliente                            | Ação                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| Documento obrigatório = negativo               | Lembrete aos Destinos do SN (tipo "lembrete de documento" ou "todos"; template fora da janela de 24h de cada telefone, formato próprio dentro) |
| DAS = pronto                                   | Busca a guia, envia aos Destinos do SN (tipo "DAS" ou "todos"), marca DAS = enviado com a data de envio |
| Sem Destino válido para o envio                | Alerta `contato_ausente` do Setor ("Cliente: sem meio de envio para o DAS (Simples Nacional)") e um aviso no sino do Líder e do Responsável (só o Líder sem Responsável ativo; nunca o Admin), uma vez por abertura |
| DAS = pendente e documento obrigatório = positivo | Alerta `das_pendente` ao setor Simples Nacional                                     |

- **Retentativa:** falha do Serpro, do armazenamento ou do envio (`ServicoExternoError`) é repetida
  até 3 vezes (2 s entre elas) antes de virar alerta `falha_envio`. Cada envio repete sozinho: o
  texto que já chegou não sai de novo quando só o documento falhou. Sem autorização vigente ou
  destinatário inválido não repete.
- **Reserva do envio do DAS:** antes de buscar e enviar, o job reserva a entrega
  (`reservar_envio_automatico`, tabela `envios_automaticos`: um token por Cliente e tipo, validade
  de 15 min). A reserva **não muda o DAS**: ele só vira `enviado` (com a data, auditado com a URA)
  ao concluir, depois de a entrega ser aceita, e só com o token da reserva. Quem não reservou (outro
  job, tentativa vigente ou o Funcionário) não envia; entrega que falha libera a reserva e o DAS
  segue `pronto`. Queda no meio deixa o DAS como estava e a reserva expira: a rodada seguinte
  retoma. Conclusão ou liberação com token antigo não têm efeito (a tentativa mais recente não é
  sobrescrita).
- **Só o job marca `enviado` (#108):** nenhum usuário (Admin inclusive) define o DAS `enviado` nem
  a data de envio pela tela, pela RPC de edição ou pela Data API; um gatilho no banco barra (erro
  `23514`), e a data é sempre derivada. O job passa porque grava com `service_role`, sem sessão
  (`auth.uid()` nulo). Definir `enviado` por engano não é possível pela tela; para desfazer um `enviado`
  basta mudar o status para outro valor (a data é limpa). ADR 0008.
- **Canal do Destino:** WhatsApp e e-mail são independentes (com "ambos" o job tenta cada canal);
  o DAS vira `enviado` se ao menos um canal entregou. Canal que falha ou não tem destinatário gera
  alerta e não derruba o outro (nem o Destino seguinte). Quando a guia do DAS tem mais canais nos
  Destinos do que os que entregaram, abre-se também
  `entrega_parcial` (no lembrete não: ele volta a sair na próxima rodada): o job
  não a resolve sozinho (o DAS já saiu de `pronto`), ela fica aberta até alguém reenviar pelo
  outro canal.
- **Guia no template:** o PDF vai para o bucket privado `guias-fiscais` e o provedor busca por link
  assinado (7 dias). Os PDFs não são removidos (ver `ponytail:` no gateway).
- **Leitura completa:** os Clientes vêm em páginas de 500 por cursor (`cliente_id`),
  abaixo do `max_rows` do PostgREST. A leitura é completa ou erro: página que falha não vira rodada
  parcial.
- **Janela de 24h:** consultada pela chave **nacional** do telefone (DDD + número, a que o
  recebimento grava em `atendimentos.chave_telefone`); o telefone de envio vai com o DDI 55.
- **Alertas:** `alertas_setor`, um aberto por Cliente e tipo (índice parcial). Repetir o alerta
  renova a mensagem e a data; ao fim da rodada o que não foi renovado é resolvido (o Cliente
  regularizou), **só para os Clientes que a rodada reavaliou** (`p_cliente_ids`). Cliente cuja
  tarefa está com a reserva ocupada por outra tentativa vigente (resultado ainda incerto) não é
  reavaliado: fica de fora da resolução, inclusive os alertas da tarefa vizinha, e a rodada seguinte
  decide. O mesmo problema não alerta duas vezes na rodada (lembrete + DAS do mesmo Cliente).
- **Auditoria:** DAS marcado como enviado grava `cliente.enviar-das-automatico` com a URA como ator.
- **Resposta:** `500` com o resumo quando `falhas > 0`, para a rodada aparecer nos logs do cron.

## Limites conhecidos

- Entrega pelo menos uma vez: se o provedor aceitou e o processo caiu antes de concluir, a reserva
  expira e a rodada seguinte reenvia a guia (o provedor não garante exatamente-uma-vez). Sem
  reconciliação automática nem painel de reservas vencidas: observar `envios_automaticos` com
  `concluido_em is null` antes de operar em produção.
- Dez execuções de 240 s somam 40 min por dia de rodada. Com envios falhando (cada um repete por
  cerca de 5 s) a carteira pode não caber: acompanhe `restantes` e os alertas.
- O job de [parcelamento](./parcelamento-cron.md), que roda nos dias 20 a 28, ainda processa tudo
  numa execução só.
- A guia de parcelamento (dias 20/22/24/26/28) é outro job: [parcelamento-cron.md](./parcelamento-cron.md).
