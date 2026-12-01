# ADR 0019 — Uma regra de recebimento de notificações, num módulo compartilhado, com o Aviso reservado ao Cliente

**Emenda (ADR 0027):** para os tipos da Ficha, os destinatários são resolvidos por Papel e Setor, não pelo Responsável do Cliente.

**Status:** proposta (2026-11-27) — mapa #353

## Contexto

A Notificação (a mensagem pelo sino aos Setores; antes "Aviso de cadastro") nasce de três gatilhos de banco que copiam a
mesma regra de destinatário ("Líder ativo do setor, mais o Responsável ativo do Cliente no setor"):
`avisar_novo_cliente_sn`, `avisar_nova_alteracao` e `avisar_sem_meio_de_envio`. O novo cliente só chega ao Líder do
Simples Nacional, e só quando o Cadastro operacional do SN nasce, então Lucro Presumido e Lucro Real não geram nada. O
sino, o gateway e os tipos moram no módulo `clientes`, embora o `atendimento` também notifique. O glossário usava
"aviso" para a mensagem pelo sino e para a mensagem enviada ao Cliente.

## Decisão

- **Um módulo `notificacoes`**, com o motor (guardar, listar o sino, marcar como vista, resolver destinatários pela regra
  do tipo) e as **fontes**, que cada módulo dono do evento declara por porta e o `main` registra. O módulo não lê tabela
  de outro módulo nem importa outro módulo (`arquitetura.md` §3.11), como a Busca (ADR 0017). Sempre com a sessão do
  usuário (RLS) na leitura.
- **Uma função de banco só**, `notificar(tipo, cliente, …)`, resolve os destinatários pela regra do tipo, compondo "Líder
  ativo do setor" e "Responsável ativo do Cliente no setor". Os gatilhos de cada módulo só a chamam; as três cópias
  deixam de existir.
- **O setor do Regime é dado**: uma tabela (`regime`, `setor`), preenchida pela migration. Todo Regime tem um setor
  responsável (hoje Simples Nacional ou Tributário); um teste garante que todo valor do enum tem linha.
- **Novo cliente**: nasce da criação do Cliente, qualquer que seja o ator, e vai ao Líder ativo do setor do Regime e dos
  seis setores que recebem todo cliente (RH, Contábil, Societário, Condomínios, Financeiro, Administrativo); a Recepção
  não recebe. Setor sem Líder ativo não é notificado, sem retroativo.
- **Mudança de responsável**: um gatilho único em `cliente_responsaveis` (atribuir e trocar notificam o novo
  Responsável; retirar notifica o Líder do setor), com resumo único por operação em lote (desativar ou mover usuário;
  atribuição em lote) e uma notificação por cliente nas operações individuais.
- **Renome**: `avisos_cadastro` passa a `notificacoes`, com o DTO, o gateway, o sino e os tipos.
- **Vocabulário**: **Notificação** é pelo sino, aos Setores; **Aviso** é a mensagem enviada ao Cliente (WhatsApp ou
  e-mail). `CONTEXT.md` registra os dois.

## Alternativa descartada

Uma função de destinatário por evento (o desenho atual): já gerou três cópias da mesma regra, e cada evento novo
(todos os setores, mudança de responsável) seria a quarta e a quinta.

## Consequências

- A migração começa por testes de caracterização do SN, rodados antes e depois. A única mudança de comportamento
  intencional é o teste "Cliente de outro regime não gera aviso", que passa a notificar o Tributário e os outros seis
  setores.
- O título "Novo Cliente no Cadastro operacional" passa a "Novo cliente", com o Regime; o destino do link é o cadastro do
  Cliente na tela do setor do destinatário.
- O sino e o contrato do módulo ganham `docs/contratos/notificacoes.md`, como a Busca.
- Depende das specs #329 e #335 (Cliente sem Responsável com "desde quando e quem retirou", atribuição em lote, gestão
  de pessoas pelo ADM) para a notificação de mudança de responsável.
