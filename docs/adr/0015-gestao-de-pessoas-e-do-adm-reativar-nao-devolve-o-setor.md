# ADR 0015 — A gestão de pessoas é do ADM; reativar não devolve o Setor e mover solta o trabalho

**Status:** aceita (2026-11-27) — mapa #330, spec #335

## Contexto

Só o Papel Admin cadastrava Líder, promovia, rebaixava e desativava, e a desativação não tinha volta. O Setor de um
usuário nunca mudava depois do cadastro, e a promoção só recusava quem era Responsável do Simples Nacional. O
autor quer reduzir aos poucos o poder do Admin e passar a estrutura de pessoas ao setor Administrativo (ADM),
como já decidiu para os Setores (ADR 0014).

## Decisão

- **O ADM gere as pessoas**: cadastra, promove e rebaixa Líder, desativa, reativa e move usuários. O Líder de
  cada Setor continua cadastrando Funcionário da própria equipe e atribuindo o Responsável; o ADM e o Admin não
  cadastram Funcionário de outro Setor. O Admin age só dentro do ADM, como válvula de segurança: cadastra,
  promove, rebaixa, desativa e reativa (não move).
- **Um usuário, um Setor, um Papel, sempre.** Não existe estado "sem Setor" nem Funcionário em dois Setores.
- **Reativar não devolve o Setor antigo.** Quem reativa informa um Setor ativo; o usuário volta como Funcionário,
  com nova Senha provisória. O trabalho já redistribuído (Clientes, Atendimentos) e a foto não voltam.
- **Sair do Setor solta o trabalho**, por uma só função de banco: desativar, mover e promover entre Setores
  retiram o usuário de Responsável (nas duas tabelas de Responsável) e devolvem os Atendimentos à espera do
  Setor de origem, com auditoria e contagens para o modal.
- **A matriz de autorização de pessoas é uma só**, de domínio, espelhada em RLS e RPC e conferida pela mesma
  tabela de casos de teste.
- **Nunca se desativa nem se move o último usuário ativo do ADM.** A conta de Papel Admin não conta: vale o
  último Líder ou Funcionário ativo que já trocou a Senha provisória: quem ainda não trocou não age pelo ADM,
  então não vale como substituto.
- **Recusa sobre quem o ator não enxerga** é auditada com o e-mail e o Setor do alvo, lidos com
  `service_role` só no caminho da recusa; se o alvo não existe, ficam o identificador pedido e o Setor do ator.
- **Recusa por estado ou regra** (pessoa desativada, papel já atribuído, Setor que já tem Líder, Responsável
  por Clientes) também gera Registro de auditoria com resultado de falha. Falha técnica não conta como recusa.
- **Atribuir e retirar Responsável** não entra nesta matriz: é ação sobre o Cliente, decidida pela matriz de
  acesso ao Cliente (ADR 0026).

## Alternativa descartada

Permitir "sem Setor" para o usuário reativado: exigiria tornar o Setor opcional no perfil e um modo de
acesso reduzido; o autor preferiu manter o Setor obrigatório.

## Consequências

- A matriz de cadastro, promoção e rebaixamento de Líder prevista na spec dos Setores (#329) passa a ser desta
  spec; a #329 só a consome.
- Reativar e mover dependem de Setor ativo, portanto da tabela `setores` (ADR 0014).
- A função única de liberar a pessoa do Setor é a migration mais delicada e vai em PR própria, sem mudar o
  comportamento da desativação.
