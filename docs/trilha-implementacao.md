# Trilha de implementação: Ficha primeiro, depois ADM, Societário e demais

Reorganizada em 2026-12-09, depois das PRs #525, #526 e #527, porque os 105 tickets que sobraram não cabem na janela de deploy. A trilha anterior (por dia, de 01/12 a 14/12) foi substituída: o calendário caiu, o que vale agora é a **ordem de prioridade** e o **agrupamento em rodadas**.

Prioridade, nesta ordem, **sem intercalar**: (A) a **Ficha de ponta a ponta**, desde o primeiro preenchimento até o aviso aos demais Setores, e depois transferência, alteração, baixa, cancelamento e as notificações de conclusão e de prazo; (B) o **Administrativo**; (C) o restante do **Societário**; (D) as demais mudanças. As rodadas 2 a 7 são só da Ficha. As PRs C1 (Providências), C2 (dashboard do Societário) e C5 (cancelamento) entram nelas porque a Ficha depende delas (A12, C5 e N3).

## Como ler

- **Rodada**: conjunto de PRs sem dependência entre si, que podem andar **ao mesmo tempo** (uma worktree por PR). Uma rodada só começa quando as PRs de que ela depende, nas rodadas anteriores, estiverem mergeadas. Dentro de uma rodada, a ordem das PRs é a de prioridade: se faltar mão, corte de baixo para cima.
- **Ficha antes de tudo**: com mão sobrando, as rodadas do Administrativo (8 a 11) podem andar em paralelo às da Ficha, mas nunca atrasam uma PR da Ficha.
- **Faixa**: a letra da PR (A Ficha, B ADM, C Societário, D demais). `N2` e `N3` são de notificações e levam a letra da frente que mais pesa.
- Cada ticket mostra o que ainda o bloqueia (`espera #N`); bloqueio já fechado não aparece. Dentro da PR, os tickets seguem a ordem da lista.
- `[x]` = implementado. `[ ]` = falta. Se uma PR ficar pesada na revisão, separe a migration e a regra de negócio da tela, nessa ordem.

## Já entregue (mergeado)

27 tickets das oito specs: #341, #386, #387, #388, #389, #390, #402, #403, #404, #405, #406, #415, #416, #417, #418, #426, #427, #428, #429, #432, #451, #495, #500, #501, #502, #503, #504. Entre eles: Setor como tabela, política de acesso ao Cliente, ADM e Societário lendo todos os Clientes, ação por token, módulo busca, lista de pessoas, carteira sem Responsável e menu da URA por lista.

## Marcos

1. **Fim da rodada 3 (corte mínimo recomendado)**: a Ficha de abertura vai de ponta a ponta (rascunho, atividade, documentos, link do prospect, confirmação, conclusão), o Cliente nasce pela Ficha e o sino avisa o Líder do Regime e os seis Setores.
2. **Fim da rodada 5**: Cliente transferido, alterado (com troca de Regime), baixado e reativado pela Ficha; Providências; dashboard do Societário.
3. **Fim da rodada 7**: cancelamento da Ficha e as notificações de conclusão e de prazo. A Ficha está completa.
4. **Fim da rodada 11**: o ADM cria, remove e reativa Setor, cadastra, move e promove pessoas, atribui em lote, vê a busca única e o dashboard.
5. **Rodada 12 e faixa D**: o restante do Societário e as demais frentes, só com folga, respeitando a ordem interna.

## Rodada 1 (2 PRs, 8 tickets): entregue

- [x] **A1: Ficha de abertura em rascunho** (spec #372; sem dependência aberta; 4 tickets)
  - Nota: Espinha da Ficha: tudo da faixa A depende dela. Começar primeiro.
    - [x] #452 (backend): Política de acesso cobre a Ficha e as regras do ADR 0020 (etapa Ficha) (livre)
    - [x] #453 (backend): Cliente ganha os dados da Ficha: schema, RLS pela política e gravação sem upload (espera #452)
    - [x] #454 (backend): Módulo fichas: Ficha de abertura em rascunho, envio e linha do tempo (espera #452)
    - [x] #455 (frontend): Aba Fichas no shell e assistente da Ficha de abertura (espera #454)

- [x] **A2: Novo cliente no sino e módulo notificacoes** (spec #359; sem dependência aberta; 4 tickets)
  - Nota: Faz o sino avisar o Líder do Regime e os seis Setores que recebem todo Cliente. Confirme em qual PR (A2 ou A7) fica o gatilho na conclusão da abertura.
    - [x] #443 (backend): Módulo notificacoes: renomear avisos de cadastro, função notificar única e caracterização do SN (livre)
    - [x] #444 (frontend): Sino no módulo notificacoes e cabeçalho do shell com o sino por slot (espera #443)
    - [x] #445 (backend): Novo cliente notifica o Líder do setor do Regime e os seis setores que recebem todo Cliente (espera #443)
    - [x] #446 (frontend): Notificação "Novo cliente" com o Regime e o link para a tela do Setor (espera #444, #445)

## Rodada 2 (4 PRs em paralelo, 7 tickets): Ficha

- [x] **A3: Atividades da Ficha** (spec #372; depende de A1; 2 tickets)
  - [x] #456 (backend): Tabela de atividades com carga inicial e as fontes de busca "atividade" e "ficha" (espera #454)
  - [x] #457 (frontend): Passo Atividade da Ficha e busca de Ficha na aba (espera #455, #456)

- [x] **A4: Documentos da Ficha** (spec #372; depende de A1; 2 tickets)
  - Nota: Paralela à A3: só dependem da A1.
    - [x] #458 (backend): Documentos da Ficha: bucket, categorias, limites e versões (espera #454)
    - [x] #459 (frontend): Passo Documentos da Ficha (espera #455, #458)

- [x] **A5: Cliente ativo pelas datas** (spec #372; depende de A1; 2 tickets)
  - Nota: Libera o selo "inicia em" e o filtro de inativos; a Ficha de alteração e a de baixa usam.
    - [x] #479 (backend): Cliente ativo derivado das datas de início e fim, num só lugar (espera #453)
    - [x] #480 (frontend): Selo "inicia em dd/mm" e filtro "inativos" com selo (espera #479)

- [x] **A6: Consulta pública de CNPJ** (spec #372; depende de A1; 1 ticket)
  - Nota: Backend pequeno; destrava a transferência e o Sócio PF/PJ.
    - [x] #476 (backend): Consulta pública de CNPJ pelo servidor, com fonte de reserva (espera #454)

## Rodada 3 (2 PRs em paralelo, 8 tickets): Ficha

- [x] **A7: Confirmação e conclusão da abertura** (spec #372; depende de A1, A3, A4; 4 tickets)
  - Nota: MARCO 1: o Cliente nasce pela Ficha e o sino avisa os Setores (confira que o gatilho do #445 dispara na conclusão do #462).
    - [x] #460 (backend): Complemento do ADM, confirmação do Admin, devolução e delegação (espera #456, #454)
    - [x] #461 (frontend): Confirmar, devolver e delegar na Ficha, com os cards por papel (espera #455, #460)
    - [x] #462 (backend): Conclusão da abertura numa RPC única: Cliente, tabelas ligadas, eventos e Ficha concluída (espera #460, #458, #453)
    - [x] #463 (frontend): Societário conclui a abertura; sai o "Cadastrar Cliente"; E2E da abertura ponta a ponta (espera #457, #459, #461, #462)

- [x] **A11: Link do prospect** (spec #372; depende de A1, A3, A4; 4 tickets)
  - Nota: Preenchimento externo do prospect. Fica depois da A7 na ordem de prioridade: a Ficha funciona sem ele (preenchimento interno).
    - [x] #472 (backend): Link do prospect: gerar e revogar; o reabrir saiu em 14/12/2026 (espera #454)
    - [x] #473 (frontend): Gerar, copiar e revogar o link do prospect na Ficha (espera #455, #472)
    - [x] #474 (backend): Ações por token do prospect: consentimento, preencher, anexar e enviar (espera #456, #458, #472)
    - [x] #475 (frontend): Tela pública isolada do prospect, com o E2E do link (espera #457, #459, #474)

## Rodada 4 (4 PRs em paralelo, 8 tickets): Ficha

- [x] **A8: Ficha de transferência recebida** (spec #372; depende de A6, A7; 2 tickets)
  - [x] #477 (backend): Ficha de transferência recebida: mínimos, CNPJ duplicado e conclusão com origem (espera #462, #476)
  - [x] #478 (frontend): Ficha de transferência e CNPJ que preenche as sugestões (espera #463, #477)

- [x] **A9: Ficha de alteração (pré-preenchida e revisão lado a lado)** (spec #372; depende de A7; 2 tickets)
  - Nota: O #483 (troca de Regime) fica para a A12: depende das Providências.
    - [x] #481 (backend): Ficha de alteração: pré-preenchida, diferença e reconferência do "antes" (espera #462)
    - [x] #482 (frontend): Abrir Ficha de alteração pelo Cliente e revisão lado a lado (espera #463, #481)

- [x] **A10: Documentos do Cliente depois da conclusão** (spec #372; depende de A7; 2 tickets)
  - [x] #486 (backend): Documentos do Cliente depois da conclusão: anexar, versões e quem lê (espera #462)
  - [x] #487 (frontend): Documentos no cadastro do Cliente, por categoria e com versões (espera #463, #486)

- [x] **C1: Providências** (spec #372; depende de A7; 2 tickets)
  - Nota: Destrava cancelamento, baixa, troca de Regime e dashboard do Societário.
    - [x] #464 (backend): Providências: catálogo inicial, cópia na Ficha, estados e trava da conclusão (espera #462)
    - [x] #465 (frontend): Providências na Ficha e no Cliente (espera #463, #464)

## Rodada 5 (2 PRs em paralelo, 5 tickets): Ficha

- [ ] **A12: Troca de Regime, baixa e reativação** (spec #372; depende de A5, A9, C1; 3 tickets)
  - Nota: MARCO 2 da Ficha: Cliente alterado, baixado e reativado.
    - [x] #483 (backend): Troca de Regime pela Ficha de alteração (espera #464, #481)
    - [x] #484 (backend): Ficha de baixa e reativação por alteração (espera #464, #479, #481)
    - [ ] #485 (frontend): Abrir Ficha de baixa e reativar empresa baixada (espera #480, #482, #484)

- [ ] **C2: Dashboard do Societário** (spec #372; depende de C1; 2 tickets)
  - [ ] #466 (backend): Dashboard do Societário: contagens e lista de providências em aberto (espera #464)
  - [ ] #467 (frontend): Dashboard do Societário com cards e lista de providências (espera #465, #466)

## Rodada 6 (1 PR, 2 tickets): Ficha

- [ ] **C5: Cancelamento da Ficha** (spec #372; depende de A7, C1, C2; 2 tickets)
  - [ ] #470 (backend): Cancelamento da Ficha: cancelar, pedir, anuir e expurgo em 90 dias (espera #464, #460)
  - [ ] #471 (frontend): Ações de cancelamento na Ficha e card "pedidos a anuir" (espera #461, #467, #470)

## Rodada 7 (1 PR, 5 tickets): Ficha

- [ ] **N3: Notificações da Ficha por Papel e Setor** (spec #372; depende de A11, A12, A2, A7, A8, C1, C5; 5 tickets)
  - Nota: Fecha o aviso de Cliente alterado, baixado e de prazo. Se a janela for curta, veja a nota 3.
    - [ ] #490 (backend): Notificador da Ficha por Papel e Setor nas transições (espera #443, #474, #472, #470, #460)
    - [ ] #491 (frontend): Notificações da Ficha no sino e sino do Admin só com elas (espera #444, #490)
    - [ ] #492 (backend): Notificações de conclusão: novo cliente transferido, Cliente baixado e mudança de Regime (espera #445, #490, #484, #483, #477)
    - [ ] #493 (backend): Jobs de aviso: link expirou sem envio e prazos de providência (espera #474, #464, #490)
    - [ ] #494 (frontend): Textos e links das notificações de conclusão e de prazo no sino (espera #491, #493, #492)

## Rodada 8 (6 PRs em paralelo, 17 tickets): Administrativo

- [ ] **B1: Tela do Setor: renomear e designar recepção** (spec #329; sem dependência aberta; 4 tickets)
  - [ ] #393 (backend): Renomear Setor (só o rótulo) (livre)
  - [ ] #394 (frontend): Tela do Setor e a ação Renomear (espera #393)
  - [ ] #397 (backend): Designar a recepção (troca atômica) (livre)
  - [ ] #398 (frontend): Ação Designar recepção na tela do Setor (espera #394, #397)

- [ ] **B2: Cadastrar Líder** (spec #335; sem dependência aberta; 2 tickets)
  - [ ] #407 (backend): Cadastrar Líder em Setor sem Líder ativo (ADM) (livre)
  - [ ] #408 (frontend): Página Cadastrar Líder (espera #407)

- [ ] **B3: Reativar e mover pessoa** (spec #335; sem dependência aberta; 4 tickets)
  - Nota: Toca a tela da pessoa, como a B2: abrir B2 e B3 em worktrees separadas e mesclar B2 antes se houver conflito.
    - [ ] #409 (backend): Reativar conta desativada em Setor ativo, como Funcionário (livre)
    - [ ] #410 (frontend): Reativar na tela da pessoa (espera #409)
    - [ ] #411 (backend): Mover Funcionário entre Setores (livre)
    - [ ] #412 (frontend): Mover na tela da pessoa, com o e2e da spec (espera #410, #411)

- [ ] **B4: Atribuição em lote** (spec #342; sem dependência aberta; 2 tickets)
  - [ ] #419 (backend): Atribuição em lote com motivo: função do banco, guarda única do Líder e Server Action (livre)
  - [ ] #420 (frontend): Seleção na lista, "Atribuir a…", modal de contagem e resultado do lote (espera #419)

- [ ] **B5: Espera dirigida ao Líder** (spec #342; sem dependência aberta; 2 tickets)
  - Nota: Pequena; sem dependência.
    - [ ] #421 (backend): Espera dirigida ao Líder por falta de Responsável: sinal na leitura (livre)
    - [ ] #422 (frontend): Etiqueta "Cliente sem Responsável" no card da espera (espera #421)

- [ ] **B7: Lista viva de Setores na URA e na transferência** (spec #329; sem dependência aberta; 3 tickets)
  - Nota: Sem dependência aberta; pode andar a qualquer momento, depois da Ficha.
    - [ ] #399 (backend): URA com a lista viva de Setores (ordem, paginação e impressão digital) (livre)
    - [ ] #400 (backend): Transferência de Atendimento só para Setor ativo (livre)
    - [ ] #401 (frontend): Select de transferência com a lista viva de Setores (espera #400)

## Rodada 9 (2 PRs em paralelo, 5 tickets): Administrativo

- [ ] **B6: Promover Funcionário de outro Setor** (spec #335; depende de B3; 2 tickets)
  - [ ] #413 (backend): Promover Funcionário de outro Setor a Líder (move e promove) (espera #411)
    - [ ] #414 (frontend): Promover de outro Setor na tela da pessoa (espera #413)

- [ ] **B8: Motivo da liberação e Setor sem Líder** (spec #342; depende de B2, B3, B4; 3 tickets)
  - [ ] #423 (backend): Liberar a pessoa do Setor informa o motivo desativação ou movimentação (espera #411, #419)
  - [ ] #424 (backend): Setor sem Líder: contagens na leitura da aba Setores (livre)
  - [ ] #425 (frontend): "Sem Líder" em destaque na aba Setores, com contagens e "Cadastrar Líder" (espera #408, #424)

## Rodada 10 (3 PRs em paralelo, 11 tickets): Administrativo

- [ ] **B9: Busca única e contagens do dashboard** (spec #352; depende de B8; 3 tickets)
  - [ ] #430 (backend): Busca única: fontes de Setores e Clientes e resultado agrupado (livre)
  - [ ] #431 (backend): Busca de Cliente da home, do SN e do RH passa ao módulo busca (espera #430)
  - [ ] #433 (backend): Contagens do dashboard do ADM e os filtros das listas que os cards abrem (espera #424)

- [ ] **B10: Criar, remover e reativar Setor** (spec #329; depende de B1, B6, B7; 4 tickets)
  - [ ] #391 (backend): Criar Setor com Líder (novo ou promovido) numa transação (espera #413)
  - [ ] #392 (frontend): Página Criar Setor com Líder (espera #391)
  - [ ] #395 (backend): Remover Setor vazio (com contagens do bloqueio) e reativar Setor (livre)
  - [ ] #396 (frontend): Remover e reativar na tela do Setor, com o e2e da spec (espera #401, #392, #394, #395)

- [ ] **N2: Notificações de Responsável e resumos de lote** (spec #359; depende de A2, B4, B8; 4 tickets)
  - [ ] #447 (backend): Mudança de Responsável individual: atribuir ou trocar notifica o novo Responsável, retirar notifica o Líder (espera #419, #443)
  - [ ] #448 (frontend): Notificações de Responsável atribuído e retirado no sino (espera #446, #447)
  - [ ] #449 (backend): Resumos de lote: desativação e movimentação por Líder, atribuição em lote por novo Responsável (espera #423, #447)
  - [ ] #450 (frontend): Resumos de lote no sino com link para o card Sem responsável (espera #448, #449)

## Rodada 11 (1 PR, 3 tickets): Administrativo

- [ ] **B11: Dashboard do ADM** (spec #352; depende de B1, B10, B3, B6, B8, B9; 3 tickets)
  - Nota: MARCO 2 do ADM.
    - [ ] #434 (frontend): Dashboard em /administrativo com os sete cards (espera #425, #433)
    - [ ] #435 (frontend): Busca única no topo do dashboard e das abas do ADM (espera #394, #434, #430)
    - [ ] #436 (frontend): Telas do Setor e da pessoa no layout do cadastro, com Voltar que preserva busca e filtros (espera #425, #414, #412, #410, #398, #396, #435)

## Rodada 12 (3 PRs em paralelo, 6 tickets): Societário

- [ ] **C3: Manutenção dos catálogos do Societário** (spec #372; depende de A3, C1; 2 tickets)
  - [ ] #468 (backend): Líder do Societário mantém o catálogo de providências, o texto das pastas e a tabela de atividades (espera #456, #464)
  - [ ] #469 (frontend): Telas de manutenção do catálogo de providências, das pastas e da tabela de atividades (espera #465, #468)

- [ ] **C4: Sócio PF/PJ na Ficha** (spec #373; depende de A1, A6, A7, A8; 2 tickets)
  - [ ] #496 (backend): Sócio PF/PJ: identificação pelo tipo e ao menos um sócio para confirmar a Ficha (espera #476, #460)
  - [ ] #498 (frontend): Passo Sócios com tipo PF/PJ, documento pelo tipo e falta de sócio na revisão (espera #478, #461, #455, #496)

- [ ] **C6: Empresas com sócio PJ** (spec #373; depende de A1, A5, C2; 2 tickets)
  - [ ] #497 (backend): Consulta única "tem sócio PJ": contagem do Societário, filtro da lista e sócios do Cliente (espera #479, #466, #453)
  - [ ] #499 (frontend): Card "Empresas com sócio PJ", lista já filtrada e seção Sócios no Cliente (espera #480, #467, #497)

## Faixa D: sem corte de prazo (só com folga)

Nada aqui bloqueia a Ficha, o ADM ou o Societário. Cada PR depende só das da própria faixa D (e a D6 da A10). Rode em paralelo quando uma worktree ficar livre.

- [ ] **D1: CND pausada** (spec #352; sem dependência aberta; 2 tickets)
  - Nota: Sem dependência.
    - [ ] #438 (backend): CND pausada por uma chave única: URA responde indisponível e o Atendimento não a oferece (livre)
    - [ ] #439 (frontend): Botão da CND some do Atendimento enquanto pausada (espera #438)

- [ ] **D2: Entrega de documento ao Cliente** (spec #352; depende de D1; 4 tickets)
  - Nota: Depois da D1.
    - [ ] #437 (backend): Módulo de entrega de documento ao Cliente, com o Atendimento como adapter (livre)
    - [ ] #440 (backend): Template universal com o documento: entrega fora da janela de 24h (espera #437)
    - [ ] #441 (backend): Entrega de documento pelo cadastro do Cliente: destino, botões disponíveis e auditoria (espera #440, #438)
    - [ ] #442 (frontend): Painel de ações de envio em toda tela de Editar cadastro (SN, RH e ADM) (espera #441)

- [ ] **D3: DARF pela DCTFWeb** (spec #384; sem dependência aberta; 2 tickets)
  - Nota: Sem dependência.
    - [ ] #505 (backend): Gateway fiscal: DARF pela DCTFWeb (livre)
    - [ ] #506 (backend): DARF automático no job do DAS, pela DCTFWeb concluída do RH (espera #505)

- [ ] **D4: DARF do mês na URA e no atendimento** (spec #384; depende de D3; 3 tickets)
  - Nota: Depois da D3.
    - [ ] #507 (backend): DARF do mês na URA (espera #506)
    - [ ] #508 (backend): DARF do mês no atendimento (Server Action) (espera #506)
    - [ ] #509 (frontend): Botão DARF em Serviços do cliente (espera #508)

- [ ] **D5: Guias em atraso** (spec #384; depende de D3; 5 tickets)
  - Nota: Depois da D3.
    - [ ] #510 (backend): Emissão da Guia em atraso por tipo e mês: guarda, validade, limite diário e auditoria (espera #505)
    - [ ] #511 (backend): Lista de meses em atraso por Cliente, com tipos por Regime e cache (espera #510)
    - [ ] #512 (backend): Guias em atraso na URA (espera #511)
    - [ ] #513 (backend): Guias em atraso no atendimento (Server Actions) (espera #511)
    - [ ] #514 (frontend): Bloco Guias em atraso em Serviços do cliente (espera #513)

- [ ] **D6: Cartão CNPJ** (spec #372; depende de A10, D2; 2 tickets)
  - Nota: Depois da D2 e da A10.
    - [ ] #488 (backend): Serviço "Cartão CNPJ" na URA e entrega pelo módulo de entrega (espera #441, #486)
    - [ ] #489 (frontend): Botão "Cartão CNPJ" em Serviços do cliente (espera #442, #488)

- [ ] **D7: DARF e Guias em atraso no cadastro do Cliente** (spec #384; depende de D2, D4, D5; 2 tickets)
  - Nota: Depois da D2, D4 e D5.
    - [ ] #515 (backend): DARF e Guias em atraso na entrega pelo cadastro do Cliente (espera #441, #513, #508)
    - [ ] #516 (frontend): Botão DARF e bloco Guias em atraso no painel de ações do cadastro (espera #442, #514, #509, #515)

---

## Resumo por faixa

| Faixa | Foco | PRs | Tickets |
| --- | --- | --- | --- |
| A | Ficha de cliente (abertura, transferência, alteração, baixa; C1, C2 e C5 entram nas rodadas da Ficha por dependência) | A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12, N3 | 37 |
| B | Administrativo (ADM) | B1, B2, B3, B4, B5, B6, B7, B8, B9, B10, N2, B11 | 36 |
| C | Societário | C1, C2, C3, C4, C5, C6 | 12 |
| D | Demais frentes (entrega, CND, DARF, Guias em atraso, Cartão CNPJ) | D1, D2, D3, D4, D5, D6, D7 | 20 |

## Notas

1. Os bloqueios são os nativos das issues, lidos da trilha de 30/11 e filtrados pelos tickets ainda abertos em 09/12. O plano foi validado por script: nenhum ticket aparece antes de um ticket aberto que o bloqueia, e os 105 tickets abertos aparecem uma vez cada.
2. Caminho crítico da Ficha: A1 → A3 → A7 → A9/C1 → A12 → N3 (rodadas 1, 2, 3, 4, 5 e 7), com C2 → C5 antes da N3. Tudo o que não está nele corre em paralelo.
3. Decisão em aberto: o #490 (notificador da Ficha) está bloqueado por #470 (cancelamento) e #474 (token do prospect), por isso fica na rodada 7, no fim da Ficha. Se o aviso de Cliente alterado ou baixado precisar entrar na janela, relaxe esses dois bloqueios no #490 e no #492 e puxe a N3 para depois da A12. Isso muda o escopo dos tickets, então não foi feito aqui.
4. Dois tickets mudaram de PR em relação à trilha anterior: #483 (troca de Regime) saiu da PR de alteração e foi para a A12 por depender das Providências (#464); #496 foi para a C4 junto do #498.
5. Conflito provável entre PRs da mesma rodada: B2 e B3 (tela da pessoa); B9 e B11 (busca do ADM). Mescle uma antes de rebasear a outra.
6. Fora desta trilha, anotado para depois: #88 (polls paralelos do Atendimento), #172 (guia da PGFN via API), #223 (atestados abonam os dias), #228 (paginador da carteira do Setor), #235 (jornada pela convenção), #59 (documentos avulsos do Cliente), #520 e #521 (testes).
