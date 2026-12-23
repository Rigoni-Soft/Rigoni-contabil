# ADR 0026 — Política de acesso: uma função e uma matriz no `shared/kernel`

**Status:** aceita (2026-11-27) — mapa #360, revisão de arquitetura da região da Ficha (candidato 1). Detalha o ADR 0016 (política única de acesso ao Cliente), que ainda não foi construída.

## Contexto

`src/shared/kernel/papeis.ts` tem 15 predicados soltos, cinco deles com o mesmo padrão `papel === "admin" || (… setor === X)`, usados por 58 arquivos. O banco repete a regra (`pode_ver_cliente`, políticas de `clientes`) e as telas ramificam de novo; nenhum teste liga o TS ao SQL. Os predicados misturam ações sobre um Cliente com acesso a telas de Setor, e o Setor é uma constante (`SETOR_SN`, `SETOR_RH`) que o ADR 0014 torna dado. A Ficha (ADR 0020) e a atividade lida pelo SN e pelo Tributário (ADR 0025) acrescentam ações e Setores.

## Decisão

- **Escopo:** a política cobre só ações sobre um **Cliente** ou uma **Ficha** (ver, editar os dados da ficha, editar cadastro operacional do SN, editar cadastro do RH, atribuir Responsável, gerir Parcelamento, anexar alteração contratual, ver documentos contratuais, ver atividade e enquadramento, criar Cliente, trocar Regime; da Ficha: preencher, completar, confirmar, delegar, concluir, ver providências, cancelar). Os predicados de acesso a **telas de Setor** (dashboard, comparativo, acompanhamento do RH) ficam em `papeis.ts`.
- **Interface:** uma função, `pode(ator, ação, recurso)`. A `ação` é uma lista fechada de nomes; a regra de cada uma é **dado** (uma matriz de ação por papel e Setor), não um `if` por função. As telas pedem tudo de uma vez (`acessosDoCliente(ator, cliente)`), derivado da mesma função. O delegado da confirmação da Ficha é dado do recurso, passado no contexto.
- **Setor na matriz** por identificador estável, em constantes nomeadas: quando o Setor virar dado (spec #329), só a origem das constantes muda.
- **Lugar:** o `shared/kernel`, o único comum que a regra `modulos-isolados` permite a todos os módulos, inclusive o futuro `fichas`.
- **Paridade com o banco:** a matriz é escrita **uma vez, em TS**; o SQL (`pode_ver_cliente`, RLS de `clientes`, storage) continua à mão. Um teste de integração percorre cada caso e confere que o SQL concorda, para as ações que o banco impõe (ver, criar, editar, anexar, documentos); ação só de tela fica só no TS.
- **Ordem da mudança, em duas etapas:** (1) refatoração **sem mudar comportamento**, com testes de caracterização da matriz atual; (2) só depois a mudança de regra (ADM lê e edita todos, Societário cria Cliente e troca Regime, SN e Tributário leem atividade).

## Alternativa descartada

Gerar o SQL a partir da matriz, ou guardar a matriz no banco para o TS ler: é mais peso do que o problema pede, e o teste de paridade já dá a garantia.

## Consequências

- Acrescentar um Setor, um papel ou uma ação passa a ser uma linha da matriz e da tabela de testes.
- Os 58 usos de `papeis.ts` migram aos poucos; os predicados de tela de Setor ficam onde estão.
- A política de criação de Cliente (hoje `meu_papel()='admin'` em duas camadas) muda de Admin para Societário numa só tabela, nas duas pontas, na etapa 2.

## Emenda (2026-12-02, #426): atribuir Responsável na Recepção é regra só da aplicação

A matriz nega `atribuir_responsavel` a quem lidera o Setor Recepção, mas o banco não: as políticas de `cliente_responsaveis` e o gatilho `proteger_cliente_responsavel` exigem apenas ser Líder do próprio Setor, então a Data API aceita a gravação. A diferença é anterior à matriz, fica por decisão do dono e a ação está fora do teste de paridade.

## Emenda (spec do sócio PJ, tarefa 7 da frente da Ficha)

O Societário não tem Responsável por Cliente, então a regra "Funcionário só enxerga os Clientes de que é Responsável" não se aplica a ele: o Líder e o Funcionário do Societário **leem todos os Clientes**, como a Recepção. A matriz ganha a linha "ver Cliente" para o Societário, com o caso de teste correspondente, e o `pode_ver_cliente` do banco a espelha na etapa 2. A leitura continua limitada aos campos que o Societário já vê (os valores seguem só do Admin e do ADM).

## Emenda (2026-12-07, #427): a linha do ADM

O Líder e o Funcionário do ADM entram na matriz com o mesmo poder: veem todos os Clientes, editam os cadastros do SN e do RH, Contatos, Parcelamentos e observações, e veem e anexam documentos contratuais. Não criam Cliente, não atribuem Responsável (recusado também no banco, inclusive no próprio Setor) e não definem Destino de envio.

Definir Destino de envio é a ação `definir_destino_de_envio` da matriz, coberta pela paridade. Ela espelha o que o banco já impunha: o Líder no próprio Setor (qualquer Setor) e o Funcionário só quando é Responsável nele; o Admin e o ADM nunca.

O ADM não lê a tabela `clientes` direto (a leitura é por `clientes_basico`). O documento contratual segue o desenho do SN e do RH, por decisão do dono: o servidor obtém o caminho por `documentos_contratuais_do_cliente` e entrega só o link assinado; a mesma função e o Storage respondem à sessão do usuário, então o caminho não é segredo para quem chama a API com o próprio token.

## Emenda (2026-12-07, #495): o Societário na etapa 2

O Líder e o Funcionário do Societário veem todos os Clientes (na matriz e em `pode_ver_cliente`) e não ganham outra ação. Como o Setor não tem Responsável por Cliente, o Líder dele também não o atribui, no app e no banco, como o ADM.

## Emenda (2026-12-08, revisão da PR #526): legado, caminho do arquivo e edição concorrente

- Os Responsáveis que o ADM e o Societário já tinham são removidos por migration, com um registro de auditoria cada e a espera dirigida a eles recalculada: sem isso ninguém os retiraria. Antes de apagar, a migration copia cada linha para `cliente_responsaveis_removidos` (só `service_role`), para a produção poder recuperá-las.
- O banco só aceita alteração contratual cujo arquivo esteja em `<cliente_id>/alteracoes-contratuais/`, para qualquer papel: o link é assinado com `service_role`, e um caminho alheio entregaria o documento de outro Cliente.
- A edição de Empresa, CNPJ e e-mail leva os valores que a tela leu; se o banco já mudou, a gravação é recusada e a pessoa atualiza a página.

## Emenda (2026-12-10, #452): a Ficha e as regras do ADR 0020 na mesma função

`pode` passa a responder também as ações da Ficha (`ACOES_DA_FICHA`, matriz `MATRIZ_DA_FICHA` ao lado da do Cliente): ver, criar por tipo, preencher, completar, confirmar, devolver, delegar, concluir, cancelar, pedir e anuir cancelamento, ver valores, gerar link e marcar providência; mais `criar_cliente_pela_ficha`, `trocar_regime` e `ver_atividade_do_cliente`.

- Só o Admin e o ADM criam abertura e transferência; Admin, ADM e Societário criam alteração e baixa; só o Admin e o ADM veem os valores e geram o link; a Recepção, o SN, o Tributário e os demais Setores ficam fora da Ficha.
- O **delegado** é dado do recurso (`delegadoDaFicha`): só o Líder do ADM ou do Societário, e só para confirmar ou devolver. Sem ser delegado, esses Líderes não confirmam; o Líder do Societário devolve sempre. Quem delega é só o Admin (o delegado não delega de novo).
- O Societário (Líder e Funcionário) conclui, marca providências, cria Cliente pela Ficha e troca o Regime; só o Societário vê as providências: o Admin e o ADM não as leem (decisão do dono, 16/12/2026). Só o Líder do Societário anui o cancelamento.
- A atividade do Cliente é lida por Admin, ADM, Societário, SN e Tributário (Líder e Funcionário; o Funcionário do SN e do Tributário só dos Clientes de que é Responsável).
- `criar_cliente` **continua só do Admin** até o ticket que remove a gravação antiga: o Cliente criado pela Ficha usa `criar_cliente_pela_ficha`, e a emenda do ADR 0020 vale quando a antiga sair.
- A regra de envio mínimo da Ficha de abertura (nome da empresa, data e Regime) mora em `shared/kernel/minimos-da-ficha.ts`: o domain a usa para recusar o envio e a tela, para apontar o que falta, sem que a presentation importe o domain. É a segunda exceção do §3.3 de `arquitetura.md` além da política de acesso.
- Espelho no banco: `pode_acao_da_ficha(acao, delegado)` (a mesma tabela de regras, em dados) e `pode_ver_atividade_do_cliente(cliente_id)`, conferidas pela tabela `CASOS_DA_FICHA` em `acesso-da-ficha-paridade.repository.test.ts`.

## Emenda (2026-12-23, revisão da PR #534): o Societário vê os documentos contratuais

Por decisão do dono, o Líder e o Funcionário do Societário veem, em só leitura, o contrato social e as alterações de todos os Clientes (`ver_documentos_contratuais` na matriz e `pode_ver_documentos_contratuais` no banco), como o `CONTEXT.md` já dizia. Substitui o "não ganha outra ação" da emenda de 07/12 (#495). O botão "Anexar alteração" do cartão do contrato segue só do Admin e do ADM; o Societário anexa alterações pela seção "Documentos" da tela do Cliente e pela Ficha de alteração.
