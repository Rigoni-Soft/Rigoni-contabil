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
| `consultarCepAction({ cep })` | `00000-000` ou `00000000` | `{ cep, logradouro, bairro, cidade, uf }` |

Erros: `VALIDATION_ERROR` (entrada ou mínimos), `FORBIDDEN`, `NOT_FOUND`, `CONFLICT` (Ficha já enviada),
`EXTERNAL_SERVICE_ERROR` (CEP fora do ar) e `PERSISTENCIA_ERROR`.

## Providências (#464)

Catálogo inicial em `test-support/catalogo-de-providencias-inicial.ts`, espelho da tabela `catalogo_de_providencias`
(seed da migration; a integração confere a paridade). Os itens vêm da planilha de providências do escritório
(procuração do escritório e da Receita, contrato de prestação, código do Simples, código no sistema contábil,
Receita Estadual, protocolo, prefeitura, alvará); a classificação em obrigatória ou postergável por tipo e Regime
segue a spec #372, e o Líder do Societário a ajusta depois (#468). As colunas de usuário e senha da planilha não
entram (ADR 0024).

| Regra | Onde |
|---|---|
| A Ficha guarda a cópia do catálogo ao nascer (`fichas.catalogo_de_providencias`, preenchida por `criar_ficha`) | banco |
| Providências da Ficha = cópia filtrada por tipo e Regime (sem Regime, só as de todos os Regimes) | `modelosDaFicha` |
| Estados: a fazer, feito, falta assinar, não se aplica; "não se aplica" e o documento anexado da categoria do modelo contam como cumpridas | `montarProvidencias` |
| Prazo = data-base da Ficha (abertura: `empresa.data`; transferência: `empresa.dataDeInicio`) + `prazoDias` do modelo | `montarProvidencias` |
| Só conclui com as obrigatórias cumpridas; a trava vale no caso de uso e na RPC `concluir_ficha_de_abertura` (`23514`, detalhe com os nomes) | `ConcluirFicha`, `providencias_da_ficha_que_travam` |
| Postergáveis viram `cliente_providencias` na conclusão; protocolo e código no sistema contábil vão para `clientes` | RPC de conclusão |
| Só o Societário marca (`marcar_providencia`); Admin, ADM e Societário leem (`ver_ficha`) | RPCs `marcar_providencia_da_ficha` e `marcar_providencia_do_cliente`, RLS |

Tabelas só com `SELECT` para `authenticated`; a escrita é pelas RPCs, que auditam (`ficha.providencia_marcada`,
`cliente.providencia_marcada`). A providência de acesso a portal guarda estado, data, quem marcou, protocolo e o
Setor que tem o acesso; nenhuma tabela tem coluna de credencial.

A leitura é no servidor (`providencias.server.ts`). Actions: `marcarProvidenciaDaFichaAction({ fichaId, chave, estado,
data, observacao, valor, setorDoAcesso })` e `marcarProvidenciaDoClienteAction({ clienteId, ... })`. Os avisos de prazo ficam no #493 e a manutenção do catálogo
no #468.


## Transferência recebida (#477)

Complementa o ADR 0023. O passo `empresa` da Ficha de transferência guarda `cnpj`, `escritorioAntigo` (texto, até 200
caracteres) e `dataDeInicio` (ISO, passada ou futura, sem teto); o `razaoSocial` e o Regime completam a confirmação.

| Regra | Onde vale |
| --- | --- |
| Criar pelo CNPJ: `criarFichaDeTransferenciaAction({ cnpj })` barra CNPJ de Cliente (ativo ou inativo) e de Ficha em andamento e devolve onde (`clienteId` ou `fichaId` em `fields`); Cliente inativo orienta à Ficha de alteração | `CriarFichaDeTransferencia`, RPC `onde_esta_o_cnpj` |
| A consulta de CNPJ (#26) preenche empresa e endereço da Ficha nova sem sobrescrever o que já está; se falhar, a Ficha nasce só com o CNPJ | `sugestoes-da-consulta.mapper` |
| Enviar exige CNPJ válido, escritório antigo, data de início e o documento de mudança de escritório; reconfere se o CNPJ ainda está livre | `pendenciasMinimasDaTransferencia`, `EnviarFicha` |
| Confirmar e concluir pedem também nome, Regime, atividade principal e sócio; a confirmação do Admin é a confirmação da transferência | `pendenciasParaConfirmar` |
| Concluir (Societário) usa a mesma RPC da abertura, `concluir_ficha_de_abertura`: grava `origem = 'transferencia'`, `escritorio_antigo` e `data_inicio_responsabilidade` no Cliente; a origem do dado tem de ser a do tipo da Ficha (`23514`) e o CNPJ tem de ser o do formulário | `AplicadorDeFichaNoClienteAdapter`, RPC |
| O prazo das providências conta da data de início (`dataDeInicio`); Cliente com início futuro fica `a_iniciar` até a data | `dataBaseDaFicha`, `situacao_do_cliente` |

Fora desta fatia: a tela (#478), o aviso "Novo cliente, transferido de outro escritório" (spec #359) e a
conferência do CNPJ no envio feito pelo link do prospect, que segue sendo barrada na conclusão pela RPC.


## Alteração de Cliente

ADR 0022. A Ficha de alteração parte de um Cliente: `criarFichaDeAlteracaoAction({ clienteId })` (Admin, ADM e
Societário) abre a Ficha pré-preenchida com os dados da Ficha do Cliente e guarda o "antes" (`ficha_dados_do_cliente_antes`,
só o servidor lê).

| Regra | Onde vale |
| --- | --- |
| `LeitorDoCliente` lê os dados da Ficha do Cliente pela RPC `ler_dados_da_ficha_do_cliente`, com os valores só para quem os vê | `src/main/leitor-do-cliente.factory.ts` |
| A revisão mostra só os campos alterados, valor atual e proposto: `ObterDiferencaDaAlteracao` devolve `campos` e `conflito` à tela da Ficha | `diferencasDaAlteracao`, RPC `ficha_de_alteracao_em_conflito` |
| Concluir aplica a alteração pela RPC `concluir_ficha_de_alteracao`: reconfere o "antes" (`PT409` "o Cliente mudou desde que o formulário foi aberto"), grava um evento de Mudança de cadastro por campo (uma linha por coleção: atividades, sócios, valores) com `ficha_id` | RPC, `mudancas_de_cadastro` |
| Os documentos do sócio removido (RG, CPF, certidão) ficam no Cliente como histórico: `cliente_documentos.socio_ref` não tem FK e a conclusão não os arquiva (decisão do dono, 22/12) | RPC `concluir_ficha_de_alteracao` |
| O evento de Mudança de cadastro das coleções sai por coleção, não por campo (decisão do dono, 22/12; a #481 pedia por campo) | RPC `concluir_ficha_de_alteracao` |
| A troca de Regime (#483) passa por esta conclusão, só do Societário (`trocar_regime`): exige a alteração contratual anexada à Ficha (`23514` "faltam providências obrigatórias"), grava o Regime novo com evento `regime` e a `ficha_id`, cria o cadastro operacional do SN ao entrar no Simples Nacional ou MEI e não apaga nada | RPC `concluir_ficha_de_alteracao` |
| Sair do Simples Nacional/MEI não apaga o cadastro operacional: a leitura (RLS, `cliente_e_do_simples_ou_mei`), `clientes_para_envio_base` (envios, lembretes, parcelamento) e o aviso de nova alteração olham o Regime | RLS, RPCs |
| A alteração só tem providências quando troca o Regime (`fichas.regime_anterior` diferente do Regime do passo): as do catálogo com tipo `alteracao`, ou seja, a alteração contratual (documento obrigatório) e as do Regime novo; as postergáveis vão para `cliente_providencias` na conclusão | `modelosDaFicha`, `providencias_da_ficha_que_travam` |
| A edição direta de empresa, CNPJ e e-mail (`editar_dados_do_cliente`) é recusada (`55000`) quando muda algo; salvar sem mudar segue aceito | RPC |
| O aviso ao Líder do Societário do ADR 0016 não dispara na conclusão: os eventos levam a Ficha em `ficha_id` | `mudancas_de_cadastro.ficha_id` |

Fora desta fatia: o botão e a revisão lado a lado (#482) e o aviso de mudança de Regime aos Setores (#492).

## Baixa e reativação (#484)

A Ficha de baixa nasce de um Cliente (`criar_ficha_de_baixa`, mesma matriz de `criar_ficha_de_baixa`), com o passo `empresa` só
de leitura (nome, CNPJ e Regime) e o passo `baixa` (`dataDeFim`, `motivo`, `escritorioQueAssume`, `contatoNome`, `contatoTelefone`).

| Regra | Onde vale |
| --- | --- |
| Mínimos para enviar e para confirmar: `dataDeFim` (data válida) e `motivo` (até 1000 caracteres); escritório (até 200) e contato são opcionais, o telefone com DDD | `pendenciasMinimasDaBaixa`, `faltam_os_minimos_da_ficha` |
| Um Cliente com baixa (data de fim gravada) ou com outra baixa em andamento não abre Ficha de baixa (`55000`) | RPC `criar_ficha_de_baixa` |
| Concluir grava `clientes.data_fim_responsabilidade` (inativo pela derivação das datas: data passada vale na hora, futura segue ativo), um evento `data_de_fim` com a Ficha e as providências postergáveis da baixa em `cliente_providencias`; o CNPJ conferido é o do Cliente | RPC `concluir_ficha_de_baixa` |
| Reativação: a Ficha de alteração mantém `empresa.dataDeFim` (só aparece quando o Cliente tem baixa) e a reativa quem o apaga; a alteração nunca põe uma data (`23514` "a baixa tem Ficha própria") | RPC `concluir_ficha_de_alteracao` |
| Quem já estava inativo (data passada) volta sem Responsável (decisão do agente: o ADR 0022 diz "o Responsável não volta"; o ADM atribui de novo); cancelar uma baixa futura mantém o Responsável | RPC `concluir_ficha_de_alteracao` |
| O aviso "Cliente baixado" aos Setores é do #492 | — |

## Dashboard do Societário (#466)

Leitura no servidor, por RPC, para quem tem `ver_ficha` (Admin, ADM e Societário; os demais Setores recebem `42501`).

| Regra | Onde vale |
| --- | --- |
| `contagens_do_dashboard_do_societario()` devolve `fichasParaConcluir` (Fichas confirmadas), `providenciasVencidas` (prazo antes de hoje, em São Paulo) e `vencemEm7Dias` (de hoje a hoje + 7) | `ObterContagensDoDashboardDoSocietario` |
| Providência em aberto: a da cópia do catálogo da Ficha **confirmada** (tipo e Regime da Ficha; na alteração só se troca o Regime) que não está feita nem "não se aplica" e não tem o documento anexado, mais as postergadas do Cliente (`cliente_providencias`) ainda abertas, de Cliente ativo ou baixado. Só a da Ficha tem prazo (data-base + dias); a do Cliente não tem | `providencias_em_aberto_base()` (sem acesso direto) |
| Rascunho e Ficha ainda com o Admin não entram: ainda não são do Societário | idem |
| `providencias_em_aberto_do_societario(filtro, pagina, limite)` traz uma linha por Ficha ou Cliente, ordenada pelo prazo mais próximo e depois pelo nome, com `total` das empresas; `filtro` é `vencidas`, `vencem_em_7_dias` ou nulo, e a lista com filtro traz só as providências dele; página a partir de 1 e no máximo 50 empresas | `ListarProvidenciasEmAberto` |
| `pedidosDeCancelamentoAAnuir` (pedidos pendentes de Fichas confirmadas) vem na mesma leitura de contagens (#470); quem decide é o Líder do Societário | `contagens_do_dashboard_do_societario()` |

## Cancelamento da Ficha (#470)

Ações em `TransitarFicha`: `cancelar`, `pedir_cancelamento`, `anuir_cancelamento` e `negar_cancelamento`. A Ficha traz
`acoes.cancelar|pedirCancelamento|anuirCancelamento|negarCancelamento`, `pontoSemVolta` e `pedidoDeCancelamento` (o pedido
pendente, com quem pediu e a justificativa) para a tela do #471.

| Regra | Onde vale |
| --- | --- |
| Cancelar direto, com motivo (até 1000), só antes da confirmação (rascunho, enviada, em complemento, aguardando confirmação, devolvida): Admin e ADM (`cancelar_ficha`); a confirmada manda pedir. A matriz do #464 não dá o cancelamento direto ao Líder do Societário delegado, e foi mantida | RPC `cancelar_ficha` |
| Pedir o cancelamento da Ficha **confirmada**, com justificativa (Admin, ADM e Societário); um pedido pendente por Ficha, e os decididos ficam de histórico em `ficha_pedidos_de_cancelamento` | RPC `pedir_cancelamento_da_ficha` |
| Ponto sem volta: abertura, com `empresa.cnpj` registrado na Ficha; transferência, com o primeiro item obrigatório marcado (estado diferente de "a fazer"); alteração e baixa não têm. Passado o ponto, o pedido é recusado (`55000`) e anuir também; negar segue valendo | `ficha_passou_do_ponto_sem_volta_interno` |
| O Líder do Societário anui (a Ficha vira `cancelada`) ou nega (segue confirmada, motivo obrigatório); a linha do tempo cita quem pediu (`envolvido`) e o pedido guarda quem decidiu. O aviso a quem pediu é do #490 | RPC `decidir_cancelamento_da_ficha` |
| Com pedido pendente a Ficha não conclui (`55000`, também no gatilho do banco): decide-se antes | gatilho `fichas_exigir_pedido_de_cancelamento_decidido`, `Ficha.concluir` |
| Concluída nunca se cancela e não aceita pedido | `exigir_estado_da_ficha` |
| Toda transição entra na linha do tempo e na auditoria (`ficha.cancelada`, `ficha.cancelamento_pedido`, `ficha.cancelamento_anuido`, `ficha.cancelamento_negado`) | `registrar_transicao_da_ficha` |
| Expurgo: a Ficha cancelada há mais de 90 dias se apaga com os arquivos pelo job diário `/api/jobs/fichas-expurgo` (separado do `/api/jobs/fichas`, que cancela as abandonadas: um não derruba o outro): primeiro `expurgar_ficha_cancelada` (confere estado e prazo de novo; a auditoria vai em nome de quem cancelou, e o cancelamento por abandono, do sistema, não tem ator; na mesma transação a Ficha entra em `fichas_arquivos_a_apagar`), depois o Storage, que apaga tudo sob `<fichaId>/` (inclusive arquivo sem registro em `ficha_documentos`) e só então tira a Ficha da fila. Falha no Storage conta em `falhas` e a Ficha segue na fila: toda rodada do job repete a limpeza pendente até concluir; a resposta do job de expurgo traz `expurgadas` e `falhas`, e a do `/api/jobs/fichas` traz `canceladas` | `ExpurgarFichasCanceladas`, `fichas_canceladas_para_expurgo` |

## Documentos do Cliente depois da conclusão

Ficam em `cliente_documentos`, no bucket `fichas`, com o caminho `<clienteId>/<arquivo>` (a alteração contratual vai em
`<clienteId>/alteracoes-contratuais/<arquivo>`).

| Regra | Onde vale |
| --- | --- |
| Anexar: o Societário, qualquer categoria; Admin e ADM, só o primeiro grupo (sócios, "Outros" e os de empresa que já existe). Anexar de novo gera a versão seguinte, nunca se apaga | `anexarDocumentoDoClienteAction`, RPC `registrar_documento_do_cliente`, `pode_anexar_no_cliente` |
| Ler: contrato social, alterações e cartão CNPJ, Líder e Responsável de todo Setor; o resto só Admin, ADM e Societário | RLS `cliente_documentos_select` (`pode_ver_documento_do_cliente`) |
| A alteração contratual anexada cria a Alteração contratual do Cliente (número sugerido ou informado e data) e dispara o aviso de nova alteração que já existe | `registrar_documento_do_cliente`, trigger `avisar_nova_alteracao` |
| `ListarDocumentosDoCliente` devolve só as versões que o ator lê (a RLS filtra); `obterLinkDoDocumentoDoClienteAction({ documentoId })` devolve um link assinado de 2 minutos | RLS e Storage |
