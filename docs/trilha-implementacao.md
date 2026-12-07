# Trilha de implementação: tickets agrupados por PR e por dia

Criada em 2026-11-30, em substituição à trilha do Avatar (spec #270) e dos Contatos por Cliente (spec #283), entregues e mergeadas até a PR #306. Cobre os 132 tickets abertos das oito specs planejadas em 30/11, em 47 PRs distribuídas em 10 dias úteis, de terça-feira 01/12 a segunda-feira 14/12:

| Spec | Frente | Tickets |
| --- | --- | --- |
| #329 | Setores: o ADM cria e remove | #386 a #401 |
| #335 | Pessoas: o ADM gere Líderes e funcionários | #402 a #414 |
| #342 | Clientes sem responsável | #341, #415 a #425 |
| #352 | Dashboard do ADM | #426 a #442 |
| #359 | Notificações de novo cliente e de Responsável | #443 a #450 |
| #372 | Ficha de cliente | #451 a #494 |
| #373 | Sócio pessoa jurídica | #495 a #499 |
| #384 | Guias atrasadas e DARF | #500 a #516 |

`[x]` = implementado. `[ ]` = falta. Cada bloco **PR** é um grupo que pode ser aberto como PR independente e testado sozinho. Dentro do dia, as PRs seguem a ordem da lista: uma PR que depende de outra do mesmo dia vem depois dela.

Cada ticket é uma fatia vertical; o rótulo `frente:` diz o que ele toca. Se uma PR ficar pesada na revisão, separe a migration e a regra de negócio da tela, nessa ordem.

## Semana 1 (terça 01/12 a segunda 07/12)

### Terça-feira, 01/12 (7 PRs, 14 tickets)

- [x] **PR 1: Setor vira tabela e módulo setores** (spec #329; sem dependência; as três issues numa PR só)
  - [x] #386 (backend): Setor vira tabela: migration do enum setor_slug para a tabela setores (sem bloqueio)
  - [x] #387 (backend): Módulo setores: leitura única, rótulos e recepção como atributo (bloqueado por #386)
  - [x] #388 (frontend): Rótulos de Setor por props e navegação sem chip para Setor sem rota (bloqueado por #387)

- [x] **PR 2: Nome do ator na auditoria** (spec #342; sem dependência)
  - [x] #415 (backend): Resolver o nome do ator (id para nome de identificação) (sem bloqueio)
  - [x] #341 (ambas): Feed de auditoria mostra e filtra o ator pelo id em vez do nome (bloqueado por #415)

- [x] **PR 3: Política de acesso ao Cliente, etapa 1** (spec #352; sem dependência)
  - [x] #426 (backend): Política de acesso ao Cliente, etapa 1: uma função e uma matriz, sem mudar comportamento (sem bloqueio)

- [x] **PR 4: Ação por token (ADR 0027)** (spec #372; sem dependência)
  - [x] #451 (backend): Ação por token: emendas de arquitetura, fábrica de acesso restrito e verificadores de CI (ADR 0027) (sem bloqueio)

- [ ] **PR 5: Autorização do ADM sobre Setores e pessoas** (spec #329, spec #335; depende da PR 1)
  - [x] #389 (backend): Autorização do ADM sobre Setores e leitura da lista de Setores (bloqueado por #387)
  - [x] #402 (backend): Liberar a pessoa do Setor: função atômica, usada pela desativação (sem bloqueio)
  - [x] #403 (backend): Matriz única de autorização de pessoas (ADM), com espelho no banco (bloqueado por #389)

- [ ] **PR 6: Módulo busca e filtros da auditoria** (spec #335, spec #352; sem dependência)
  - [x] #404 (backend): Módulo busca: motor, unaccent e contrato (sem bloqueio)
  - [x] #432 (backend): Filtros de ação e alvo da auditoria passam ao módulo busca (bloqueado por #404)

- [ ] **PR 7: Regra de atraso e gateway fiscal do DAS** (spec #384; sem dependência)
  - [x] #503 (backend): Regra de atraso no domínio: janela de 12 meses e mês do vencimento; sem próximo dia útil, ADR 0028 revisto (sem bloqueio)
  - [x] #504 (backend): Gateway fiscal: DAS do Simples por período, sem data de consolidação (ADR 0028 revisto), DAS do MEI, recusas esperadas e procuração única (sem bloqueio)

### Quarta-feira, 02/12 (6 PRs, 13 tickets)

- [ ] **PR 8: Home do ADM com a aba Setores** (spec #329; depende das PRs 1 e 5)
  - [x] #390 (frontend): `/administrativo` como home do ADM, com a aba Setores (bloqueado por #388 e #389)

- [ ] **PR 9: ADM lê e edita o Cliente** (spec #352; depende das PRs 1 e 3)
  - [x] #427 (backend): ADM lê todos os Clientes e os documentos contratuais (política, etapa 2) (bloqueado por #386 e #426)
  - [x] #428 (backend): Editar dados do Cliente e evento de Mudança de cadastro (bloqueado por #427)
  - [x] #429 (frontend): Cadastro do Cliente no ADM: página pela política, cartão Dados do Cliente e documentos (bloqueado por #428)

- [ ] **PR 10: Societário lê todos os Clientes** (spec #373; depende das PRs 3 e 9)
  - [x] #495 (backend): Societário lê todos os Clientes: matriz, pode_ver_cliente e paridade (ADR 0026) (bloqueado por #427 e #426)

- [ ] **PR 11: Lista de pessoas e aba Funcionários e Líderes** (spec #335; depende das PRs 1, 5, 6 e 8)
  - [x] #405 (backend): Lista de pessoas: consulta única, filtros e fonte de pessoas na busca (bloqueado por #387 e #404 e #403)
  - [x] #406 (frontend): Aba Funcionários e Líderes e tela da pessoa com promover, rebaixar e desativar (bloqueado por #390 e #403 e #405)

- [ ] **PR 12: Carteira sem Responsável e card** (spec #342; depende da PR 2)
  - [x] #416 (backend): Carteira sem Responsável por Setor: contar e listar uma página (bloqueado por #415)
  - [x] #417 (frontend): Card "Sem responsável" no SN e no RH e a lista com desde e retirado por (bloqueado por #416)
  - [x] #418 (frontend): Faixa "Cliente sem Responsável neste Setor" no cadastro do Cliente (bloqueado por #416)

- [ ] **PR 13: Menu da URA por lista e catálogo de serviços** (spec #384; sem dependência)
  - [x] #500 (backend): Menu da URA montado de uma lista, com numeração derivada e paginação (sem bloqueio)
  - [ ] #501 (backend): Catálogo único de serviços do cliente (sem bloqueio)
  - [ ] #502 (frontend): Painel de Serviços do cliente lido do catálogo (bloqueado por #501)

### Quinta-feira, 03/12 (5 PRs, 14 tickets)

- [ ] **PR 14: Tela do Setor: renomear e designar recepção** (spec #329; depende das PRs 5 e 8)
  - [ ] #393 (backend): Renomear Setor (só o rótulo) (bloqueado por #389)
  - [ ] #394 (frontend): Tela do Setor e a ação Renomear (bloqueado por #390 e #393)
  - [ ] #397 (backend): Designar a recepção (troca atômica) (bloqueado por #389)
  - [ ] #398 (frontend): Ação Designar recepção na tela do Setor (bloqueado por #394 e #397)

- [ ] **PR 15: Cadastrar Líder** (spec #335; depende das PRs 5 e 11)
  - [ ] #407 (backend): Cadastrar Líder em Setor sem Líder ativo (ADM) (bloqueado por #403)
  - [ ] #408 (frontend): Página Cadastrar Líder (bloqueado por #406 e #407)

- [ ] **PR 16: Dados da Ficha e Ficha de abertura em rascunho** (spec #372; depende da PR 9)
  - [ ] #452 (backend): Política de acesso cobre a Ficha e as regras do ADR 0020 (etapa Ficha) (bloqueado por #427)
  - [ ] #453 (backend): Cliente ganha os dados da Ficha: schema, RLS pela política e gravação sem upload (bloqueado por #428 e #452)
  - [ ] #454 (backend): Módulo fichas: Ficha de abertura em rascunho, envio e linha do tempo (bloqueado por #452)
  - [ ] #455 (frontend): Aba Fichas no shell e assistente da Ficha de abertura (bloqueado por #454)

- [ ] **PR 17: Atribuição em lote** (spec #342; depende da PR 12)
  - [ ] #419 (backend): Atribuição em lote com motivo: função do banco, guarda única do Líder e Server Action (bloqueado por #416)
  - [ ] #420 (frontend): Seleção na lista, "Atribuir a…", modal de contagem e resultado do lote (bloqueado por #419 e #417)

- [ ] **PR 18: Espera dirigida ao Líder** (spec #342; sem dependência)
  - [ ] #421 (backend): Espera dirigida ao Líder por falta de Responsável: sinal na leitura (sem bloqueio)
  - [ ] #422 (frontend): Etiqueta "Cliente sem Responsável" no card da espera (bloqueado por #421)

### Sexta-feira, 04/12 (4 PRs, 13 tickets)

- [ ] **PR 19: Reativar e mover pessoa** (spec #335; depende das PRs 1, 5 e 11)
  - [ ] #409 (backend): Reativar conta desativada em Setor ativo, como Funcionário (bloqueado por #387 e #403)
  - [ ] #410 (frontend): Reativar na tela da pessoa (bloqueado por #406 e #409)
  - [ ] #411 (backend): Mover Funcionário entre Setores (bloqueado por #387 e #403 e #402)
  - [ ] #412 (frontend): Mover na tela da pessoa, com o e2e da spec (bloqueado por #410 e #411)

- [ ] **PR 20: Promover Funcionário de outro Setor** (spec #335; depende das PRs 11 e 19)
  - [ ] #413 (backend): Promover Funcionário de outro Setor a Líder (move e promove) (bloqueado por #411)
  - [ ] #414 (frontend): Promover de outro Setor na tela da pessoa (bloqueado por #406 e #413)

- [ ] **PR 21: Lista viva de Setores na URA e na transferência** (spec #329; depende da PR 1)
  - [ ] #399 (backend): URA com a lista viva de Setores (ordem, paginação e impressão digital) (bloqueado por #387)
  - [ ] #400 (backend): Transferência de Atendimento só para Setor ativo (bloqueado por #387)
  - [ ] #401 (frontend): Select de transferência com a lista viva de Setores (bloqueado por #388 e #400)

- [ ] **PR 22: Atividades e documentos da Ficha** (spec #372; depende das PRs 6 e 16)
  - [ ] #456 (backend): Tabela de atividades com carga inicial e as fontes de busca "atividade" e "ficha" (bloqueado por #404 e #454)
  - [ ] #457 (frontend): Passo Atividade da Ficha e busca de Ficha na aba (bloqueado por #455 e #456)
  - [ ] #458 (backend): Documentos da Ficha: bucket, categorias, limites e versões (bloqueado por #454)
  - [ ] #459 (frontend): Passo Documentos da Ficha (bloqueado por #455 e #458)

### Segunda-feira, 07/12 (4 PRs, 13 tickets)

- [ ] **PR 23: Criar, remover e reativar Setor** (spec #329; depende das PRs 5, 8, 14, 20 e 21)
  - [ ] #391 (backend): Criar Setor com Líder (novo ou promovido) numa transação (bloqueado por #413 e #389)
  - [ ] #392 (frontend): Página Criar Setor com Líder (bloqueado por #390 e #391)
  - [ ] #395 (backend): Remover Setor vazio (com contagens do bloqueio) e reativar Setor (bloqueado por #389)
  - [ ] #396 (frontend): Remover e reativar na tela do Setor, com o e2e da spec (bloqueado por #401 e #392 e #394 e #395)

- [ ] **PR 24: Motivo da liberação e Setor sem Líder** (spec #342; depende das PRs 5, 8, 12, 15, 17 e 19)
  - [ ] #423 (backend): Liberar a pessoa do Setor informa o motivo desativação ou movimentação (bloqueado por #411 e #402 e #419)
  - [ ] #424 (backend): Setor sem Líder: contagens na leitura da aba Setores (bloqueado por #389 e #416)
  - [ ] #425 (frontend): "Sem Líder" em destaque na aba Setores, com contagens e "Cadastrar Líder" (bloqueado por #408 e #390 e #424)

- [ ] **PR 25: Confirmação e conclusão da abertura** (spec #372; depende das PRs 16 e 22)
  - [ ] #460 (backend): Complemento do ADM, confirmação do Admin, devolução e delegação (bloqueado por #456 e #454)
  - [ ] #461 (frontend): Confirmar, devolver e delegar na Ficha, com os cards por papel (bloqueado por #455 e #460)
  - [ ] #462 (backend): Conclusão da abertura numa RPC única: Cliente, tabelas ligadas, eventos e Ficha concluída (bloqueado por #460 e #458 e #453)
  - [ ] #463 (frontend): Societário conclui a abertura; sai o "Cadastrar Cliente"; E2E da abertura ponta a ponta (bloqueado por #457 e #459 e #461 e #462)

- [ ] **PR 26: Cliente ativo pelas datas** (spec #372; depende da PR 16)
  - [ ] #479 (backend): Cliente ativo derivado das datas de início e fim, num só lugar (bloqueado por #453)
  - [ ] #480 (frontend): Selo "inicia em dd/mm" e filtro "inativos" com selo (bloqueado por #479)

## Semana 2 (terça 08/12 a segunda 14/12)

### Terça-feira, 08/12 (4 PRs, 13 tickets)

- [ ] **PR 27: Módulo notificacoes, sino e Novo cliente** (spec #359; depende da PR 1)
  - [ ] #443 (backend): Módulo notificacoes: renomear avisos de cadastro, função notificar única e caracterização do SN (sem bloqueio)
  - [ ] #444 (frontend): Sino no módulo notificacoes e cabeçalho do shell com o sino por slot (bloqueado por #443)
  - [ ] #445 (backend): Novo cliente notifica o Líder do setor do Regime e os seis setores que recebem todo Cliente (bloqueado por #386 e #443)
  - [ ] #446 (frontend): Notificação "Novo cliente" com o Regime e o link para a tela do Setor (bloqueado por #444 e #445)

- [ ] **PR 28: Busca única e contagens do dashboard** (spec #352; depende das PRs 5, 6, 9, 11 e 24)
  - [ ] #430 (backend): Busca única: fontes de Setores e Clientes e resultado agrupado (bloqueado por #405 e #404 e #389 e #427)
  - [ ] #431 (backend): Busca de Cliente da home, do SN e do RH passa ao módulo busca (bloqueado por #430)
  - [ ] #433 (backend): Contagens do dashboard do ADM e os filtros das listas que os cards abrem (bloqueado por #424 e #405 e #402)

- [ ] **PR 29: Providências** (spec #372; depende da PR 25)
  - [ ] #464 (backend): Providências: catálogo inicial, cópia na Ficha, estados e trava da conclusão (bloqueado por #462)
  - [ ] #465 (frontend): Providências na Ficha e no Cliente (bloqueado por #463 e #464)

- [ ] **PR 30: Link do prospect** (spec #372; depende das PRs 4, 16 e 22)
  - [ ] #472 (backend): Link do prospect: gerar, revogar e reabrir (bloqueado por #454)
  - [ ] #473 (frontend): Gerar, copiar, revogar e reabrir o link do prospect na Ficha (bloqueado por #455 e #472)
  - [ ] #474 (backend): Ações por token do prospect: consentimento, preencher, anexar e enviar (bloqueado por #456 e #458 e #472 e #451)
  - [ ] #475 (frontend): Tela pública isolada do prospect, com o E2E do link (bloqueado por #457 e #459 e #474)

### Quarta-feira, 09/12 (4 PRs, 13 tickets)

- [ ] **PR 31: Dashboard do ADM** (spec #352; depende das PRs 8, 9, 11, 14, 19, 20, 23, 24 e 28)
  - [ ] #434 (frontend): Dashboard em /administrativo com os sete cards (bloqueado por #425 e #406 e #390 e #433)
  - [ ] #435 (frontend): Busca única no topo do dashboard e das abas do ADM (bloqueado por #406 e #394 e #434 e #430 e #429)
  - [ ] #436 (frontend): Telas do Setor e da pessoa no layout do cadastro, com Voltar que preserva busca e filtros (bloqueado por #425 e #414 e #412 e #410 e #398 e #396 e #435)

- [ ] **PR 32: Notificações de Responsável e resumos de lote** (spec #359; depende das PRs 12, 17, 24 e 27)
  - [ ] #447 (backend): Mudança de Responsável individual: atribuir ou trocar notifica o novo Responsável, retirar notifica o Líder (bloqueado por #419 e #443)
  - [ ] #448 (frontend): Notificações de Responsável atribuído e retirado no sino (bloqueado por #446 e #447)
  - [ ] #449 (backend): Resumos de lote: desativação e movimentação por Líder, atribuição em lote por novo Responsável (bloqueado por #423 e #447)
  - [ ] #450 (frontend): Resumos de lote no sino com link para o card Sem responsável (bloqueado por #417 e #448 e #449)

- [ ] **PR 33: Dashboard do Societário e manutenção dos catálogos** (spec #372; depende das PRs 22 e 29)
  - [ ] #466 (backend): Dashboard do Societário: contagens e lista de providências em aberto (bloqueado por #464)
  - [ ] #467 (frontend): Dashboard do Societário com cards e lista de providências (bloqueado por #465 e #466)
  - [ ] #468 (backend): Líder do Societário mantém o catálogo de providências, o texto das pastas e a tabela de atividades (bloqueado por #456 e #464)
  - [ ] #469 (frontend): Telas de manutenção do catálogo de providências, das pastas e da tabela de atividades (bloqueado por #465 e #468)

- [ ] **PR 34: Documentos do Cliente depois da conclusão** (spec #372; depende da PR 25)
  - [ ] #486 (backend): Documentos do Cliente depois da conclusão: anexar, versões e quem lê (bloqueado por #462)
  - [ ] #487 (frontend): Documentos no cadastro do Cliente, por categoria e com versões (bloqueado por #463 e #486)

### Quinta-feira, 10/12 (5 PRs, 14 tickets)

- [ ] **PR 35: CND pausada** (spec #352; sem dependência)
  - [ ] #438 (backend): CND pausada por uma chave única: URA responde indisponível e o Atendimento não a oferece (sem bloqueio)
  - [ ] #439 (frontend): Botão da CND some do Atendimento enquanto pausada (bloqueado por #438)

- [ ] **PR 36: Entrega de documento ao Cliente** (spec #352; depende das PRs 9 e 35)
  - [ ] #437 (backend): Módulo de entrega de documento ao Cliente, com o Atendimento como adapter (sem bloqueio)
  - [ ] #440 (backend): Template universal com o documento: entrega fora da janela de 24h (bloqueado por #437)
  - [ ] #441 (backend): Entrega de documento pelo cadastro do Cliente: destino, botões disponíveis e auditoria (bloqueado por #440 e #438 e #427)
  - [ ] #442 (frontend): Painel de ações de envio em toda tela de Editar cadastro (SN, RH e ADM) (bloqueado por #441 e #429)

- [ ] **PR 37: Ficha de transferência recebida** (spec #372; depende das PRs 16 e 25)
  - [ ] #476 (backend): Consulta pública de CNPJ pelo servidor, com fonte de reserva (bloqueado por #454)
  - [ ] #477 (backend): Ficha de transferência recebida: mínimos, CNPJ duplicado e conclusão com origem (bloqueado por #462 e #476)
  - [ ] #478 (frontend): Ficha de transferência e CNPJ que preenche as sugestões (bloqueado por #463 e #477)

- [ ] **PR 38: Ficha de alteração e troca de Regime** (spec #372; depende das PRs 25 e 29)
  - [ ] #481 (backend): Ficha de alteração: pré-preenchida, diferença e reconferência do "antes" (bloqueado por #462)
  - [ ] #482 (frontend): Abrir Ficha de alteração pelo Cliente e revisão lado a lado (bloqueado por #463 e #481)
  - [ ] #483 (backend): Troca de Regime pela Ficha de alteração (bloqueado por #464 e #481)

- [ ] **PR 39: DARF pela DCTFWeb** (spec #384; depende da PR 7)
  - [ ] #505 (backend): Gateway fiscal: DARF pela DCTFWeb (bloqueado por #504)
  - [ ] #506 (backend): DARF automático no job do DAS, pela DCTFWeb concluída do RH (bloqueado por #505)

### Sexta-feira, 11/12 (5 PRs, 13 tickets)

- [ ] **PR 40: Cancelamento da Ficha** (spec #372; depende das PRs 25, 29 e 33)
  - [ ] #470 (backend): Cancelamento da Ficha: cancelar, pedir, anuir e expurgo em 90 dias (bloqueado por #464 e #460)
  - [ ] #471 (frontend): Ações de cancelamento na Ficha e card "pedidos a anuir" (bloqueado por #461 e #467 e #470)

- [ ] **PR 41: Ficha de baixa e reativação** (spec #372; depende das PRs 26, 29 e 38)
  - [ ] #484 (backend): Ficha de baixa e reativação por alteração (bloqueado por #464 e #479 e #481)
  - [ ] #485 (frontend): Abrir Ficha de baixa e reativar empresa baixada (bloqueado por #480 e #482 e #484)

- [ ] **PR 42: Cartão CNPJ** (spec #372; depende das PRs 13, 34 e 36)
  - [ ] #488 (backend): Serviço "Cartão CNPJ" na URA e entrega pelo módulo de entrega (bloqueado por #500 e #441 e #486)
  - [ ] #489 (frontend): Botão "Cartão CNPJ" em Serviços do cliente (bloqueado por #442 e #488)

- [ ] **PR 43: Sócio PF/PJ e empresas com sócio PJ** (spec #373; depende das PRs 10, 16, 25, 26, 33 e 37)
  - [ ] #496 (backend): Sócio PF/PJ: identificação pelo tipo e ao menos um sócio para confirmar a Ficha (bloqueado por #476 e #460)
  - [ ] #497 (backend): Consulta única "tem sócio PJ": contagem do Societário, filtro da lista e sócios do Cliente (bloqueado por #479 e #466 e #453 e #495)
  - [ ] #498 (frontend): Passo Sócios com tipo PF/PJ, documento pelo tipo e falta de sócio na revisão (bloqueado por #478 e #461 e #455 e #496)
  - [ ] #499 (frontend): Card "Empresas com sócio PJ", lista já filtrada e seção Sócios no Cliente (bloqueado por #480 e #467 e #497)

- [ ] **PR 44: DARF do mês na URA e no atendimento** (spec #384; depende das PRs 13 e 39)
  - [ ] #507 (backend): DARF do mês na URA (bloqueado por #506 e #501 e #500)
  - [ ] #508 (backend): DARF do mês no atendimento (Server Action) (bloqueado por #506 e #501)
  - [ ] #509 (frontend): Botão DARF em Serviços do cliente (bloqueado por #502 e #508)

### Segunda-feira, 14/12 (3 PRs, 12 tickets)

- [ ] **PR 45: Guias em atraso** (spec #384; depende das PRs 7, 13 e 39)
  - [ ] #510 (backend): Emissão da Guia em atraso por tipo e mês: guarda, validade, limite diário e auditoria (bloqueado por #505 e #504 e #503)
  - [ ] #511 (backend): Lista de meses em atraso por Cliente, com tipos por Regime e cache (bloqueado por #510)
  - [ ] #512 (backend): Guias em atraso na URA (bloqueado por #511 e #501 e #500)
  - [ ] #513 (backend): Guias em atraso no atendimento (Server Actions) (bloqueado por #511 e #501)
  - [ ] #514 (frontend): Bloco Guias em atraso em Serviços do cliente (bloqueado por #502 e #513)

- [ ] **PR 46: DARF e Guias em atraso no cadastro do Cliente** (spec #384; depende das PRs 36, 44 e 45)
  - [ ] #515 (backend): DARF e Guias em atraso na entrega pelo cadastro do Cliente (bloqueado por #441 e #513 e #508)
  - [ ] #516 (frontend): Botão DARF e bloco Guias em atraso no painel de ações do cadastro (bloqueado por #442 e #514 e #509 e #515)

- [ ] **PR 47: Notificações da Ficha** (spec #372; depende das PRs 25, 27, 29, 30, 37, 38, 40 e 41)
  - [ ] #490 (backend): Notificador da Ficha por Papel e Setor nas transições (bloqueado por #443 e #474 e #472 e #470 e #460)
  - [ ] #491 (frontend): Notificações da Ficha no sino e sino do Admin só com elas (bloqueado por #444 e #490)
  - [ ] #492 (backend): Notificações de conclusão: novo cliente transferido, Cliente baixado e mudança de Regime (bloqueado por #445 e #490 e #484 e #483 e #477)
  - [ ] #493 (backend): Jobs de aviso: link expirou sem envio e prazos de providência (bloqueado por #474 e #464 e #490)
  - [ ] #494 (frontend): Textos e links das notificações de conclusão e de prazo no sino (bloqueado por #491 e #493 e #492)

---

## Notas

- As dependências entre tickets são os bloqueios nativos das issues (lidos em 30/11). As dependências entre PRs foram derivadas deles. Confirme antes de abrir cada PR.
- A ordem foi validada por script: nenhum ticket aparece antes de um ticket que o bloqueia.
- Pode começar já, sem bloqueio: #386, #402, #404, #415, #421, #426, #437, #438, #443, #451, #500, #501, #503 e #504.
- Caminho crítico: a Ficha de cliente (spec #372) tem a cadeia mais longa (#427 → #452 → #454 → #456 → #460 → #462 → #464 → #470 → #490 → #491 → #494). Atraso nela empurra o último dia; as specs #329, #335 e #342 fecham na primeira semana e liberam folga.
- Ritmo: 12 a 14 tickets por dia. Dia que atrasar, puxe o que sobrou para o seguinte antes de começar as PRs novas.
- Fora desta trilha, anotado para depois: #88 (polls paralelos do Atendimento), #172 (guia da PGFN via API), #223 (atestados abonam os dias), #228 (paginador da carteira do Setor), #235 (jornada pela convenção) e #59 (documentos avulsos do Cliente).
