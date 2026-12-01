# Pesquisa: a guia atrasada sai reajustada (multa e juros) no Integra Contador? (#376)

Mapa wayfinder #374. Fonte única: documentação OFICIAL do Integra Contador no API Center do Serpro, base
`https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/` (abaixo, `BASE`), lida em 30/11/2026.
Ponto de partida: `docs/pesquisa/serpro-api.md`, `docs/pesquisa/serpro-guia-parcelamento.md` e o gateway
`src/modules/clientes/infra/gateways/obrigacoes-fiscais-serpro.gateway.ts`.

Convenção: **FATO** = texto lido na página citada (entre aspas quando literal). **INFERÊNCIA** = leitura minha, não
afirmada pela documentação. **NÃO CONFIRMADO** = a documentação não diz; a prova a fazer fica na seção 6.

Ressalva de método: as páginas foram lidas por uma ferramenta que resume o HTML, com citações literais pedidas
explicitamente. Onde a citação saiu truncada está marcado. Duas páginas do PGDAS-D (retorno de exemplo) têm ~480 mil
caracteres (PDF em base64) e só foram lidas em parte. O portal devolveu 403 na raiz e 500 em algumas páginas
(`pgmei/servicos/gerar_das_pdf/`, `pgdasd/servicos/gerar_das_avulso/`; as URLs certas estão na seção Fontes).

## Fontes

- [Serviços x Procurações](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/servicos_vs_procuracoes/)
- [PGDAS-D — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/)
- [PGDAS-D — Gerar DAS (GERARDAS12)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/gerar_das/)
- [PGDAS-D — Gerar DAS avulso](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/gerar_dasavulso/)
- [PGDAS-D — Gerar DAS cobrança (GERARDASCOBRANCA17)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/gerar_dascobranca/)
- [PGDAS-D — Gerar DAS de processo (GERARDASPROCESSO18)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/gerar_dasprocesso/)
- [PGDAS-D — Mensagens](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/mensagens/)
- [PGDAS-D — retorno de exemplo do Gerar DAS](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/exemplos/retorno_gerar_das/)
- [PGMEI — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/)
- [PGMEI — Gerar DAS (GERARDASPDF21)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/servicos/gerar_das/)
- [PGMEI — Gerar DAS código de barras (GERARDASCODBARRA22)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/servicos/gerar_das_cod_barras/)
- [PGMEI — Mensagens](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/mensagens/)
- [PGMEI — retorno de exemplo do Gerar DAS](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/exemplos/retorno_gerar_das/)
- Parcelamento, emissão: [PARCSN](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/parcsn/servicos/emite_das/),
  [PARCMEI](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/parcmei/servicos/emite_das/),
  [PERTSN](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/pertsn/servicos/emite_das/),
  [PERTMEI](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/pertmei/servicos/emite_das/),
  [RELPSN](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/relpsn/servicos/emite_das/),
  [RELPMEI](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/relpmei/servicos/emite_das/)
- Parcelamento, consulta de parcelas (`.../servicos/consulta_parcelas_impressao/`): PARCSN, PARCMEI, PERTSN, PERTMEI, RELPSN, RELPMEI (mesmo padrão de URL sob `BASE solucoes/integra-parcelamento/<modalidade>/`)
- [PARCSN — Consultar Parcelamento (OBTERPARC164)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/parcsn/servicos/consulta_parcelamento/)
- Mensagens: `BASE solucoes/integra-parcelamento/<modalidade>/mensagens/` para parcsn, parcmei, pertsn, pertmei, relpsn, relpmei
- [PARCSN — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/parcsn/) e [PERTSN — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-parcelamento/pertsn/)

## 1. DAS do Simples Nacional (PGDASD / GERARDAS12)

### Fatos

- Finalidade ([Gerar DAS](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/gerar_das/)):
  "Essa funcionalidade permite a geração do DAS de uma declaração previamente transmitida." e "É possível também a
  geração de um DAS para data de consolidação posterior."
- Entrada, literal: `periodoApuracao` "Período de Apuração no formato AAAAMM", String(6), SIM; `dataConsolidacao`
  "Data de consolidação no formato AAAAMMDD - Data futura", String(8), NÃO.
- **"Data futura" é literal**, mas é só o sufixo da descrição do campo; não há nota, aviso nem tabela de erros na página
  (nenhuma seção "Erros"; ela remete às Mensagens do PGDAS-D). A página não define "futura" em relação a quê, nem diz o
  que acontece com a data de hoje.
- O exemplo de requisição da página usa `"dataConsolidacao": "20220831"` com `periodoApuracao` `201801` (retorno
  de exemplo, [link](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/exemplos/retorno_gerar_das/)):
  a data do exemplo é passada em relação à data da página (10/04/2026), contradizendo "futura". O JSON de exemplo da
  página tem erro de sintaxe (falta `:`).
- Saída: `detalhamento.valores` com `principal`, `multa`, `juros`, `total` (todos Number); `dataVencimento`,
  `dataLimiteAcolhimento` (AAAAMMDD); `composicao[]` com valores por tributo.
- O retorno de exemplo (PA `201801`, `dataConsolidacao` `20220831`) traz `principal` 40.00, `multa` 8.00, `juros`
  10.15, `total` 58.15 e `dataLimiteAcolhimento` `20220831` (igual à data pedida). Ou seja: no exemplo oficial, um
  PA antigo sai com multa e juros.
- Mensagens ([PGDAS-D Mensagens](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/mensagens/)),
  literais:
  - `EntradaIncorreta-PGDASD-MSG_ISN_066`: "O débito tem o valor menor que R$ 10,00. Não será possível a geração." (ação:
    "Este período não poderá ser gerado.")
  - `MSG_ISN_005`: "Não há declaração transmitida para o período informado."
  - `MSG_ISN_027`: "Não há declaração transmitida para o parâmetro informado."
  - `MSG_ISN_070`: "Não foram encontrados débitos de Simples Nacional para este período. O contribuinte não possui débitos
    neste período."
  - `MSG_ISN_004`: "Taxa Selic não cadastrada." (ação: "A taxa Selic ainda não foi cadastrada pela RFB. Aguardar o próximo dia útil.")
  - `MSG_ISN_028` (DAS não encontrado pelo número) e `MSG_ISN_069` (DAS avulso de período sem declaração) são de
    outros serviços.
- Não há, no catálogo do PGDAS-D, mensagem específica para "período já pago" nem para "data de consolidação inválida".
- Serviços correlatos do mesmo sistema (PGDASD), com páginas lidas:
  - **Gerar DAS avulso**: "Esta funcionalidade gera um DAS Avulso." Entrada `periodoApuracao`, `listaTributos[]`
    (obrigatória, com `codigo`, `valor`, ...), `dataConsolidacao` ("Data que se deseja emitir o DAS. Caso a emissão seja
    no próprio dia não informar este campo.", Number, NÃO) e `prorrogacaoEspecial`. A saída traz `multa` e `juros`.
    Exige o valor do tributo (não serve para "reemitir o devido").
  - **Gerar DAS cobrança** (`GERARDASCOBRANCA17`): "gera um DAS (Documento de Arrecadação) com os débitos em sistema de
    cobrança." Entrada só `periodoApuracao` (Number, SIM). Não tem campo de data.
  - **Gerar DAS de processo** (`GERARDASPROCESSO18`): "com os débitos de processo em sistema de cobrança." Entrada só
    `numeroProcesso`.

### Inferência

- A descrição "Data futura" + "É possível também a geração de um DAS para data de consolidação posterior" sugere que o
  campo serve para postergar o pagamento (a guia consolidada até a data informada). Sem o campo, o servidor deve
  consolidar na data do dia (o `GERARDASAVULSO` diz isso expressamente: "Caso a emissão seja no próprio dia não
  informar este campo"; para o `GERARDAS12`, **só por analogia**).
- INFERÊNCIA: o DAS de PA vencido sai com multa e juros no valor `total` (o exemplo mostra isso), logo chamar
  `GERARDAS12` só com `periodoApuracao` já deve devolver a guia reajustada até hoje. O gateway atual faz exatamente isso
  (só `periodoApuracao`, e só do mês anterior).

### NÃO CONFIRMADO

- Se `dataConsolidacao` = hoje é aceita ou recusada em `GERARDAS12` (a página diz só "Data futura"). Recomendação:
  **omitir o campo para consolidar hoje**.
- Se data passada é recusada em `GERARDAS12` (o exemplo oficial usa uma data passada; o PGMEI recusa, ver seção 2).
- Se período antigo é aceito sem limite (o PGMEI cita "Período de Apuração decadente" como recusa; o PGDAS-D não diz).
- Mensagem de "já pago" no PGDAS-D.

## 2. DAS do MEI (PGMEI / GERARDASPDF21)

### Fatos

- Finalidade ([Gerar DAS](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/servicos/gerar_das/)):
  "Este serviço permite a geração de DAS para um contribuinte MEI."
- Entrada literal: `periodoApuracao` "Período de apuração no formato AAAAMM", String, SIM; `dataConsolidacao` "Data de
  consolidação no formato AAAAMMDD", String, NÃO. **Aqui a descrição não diz "futura"**; a página não tem notas e o
  exemplo de requisição não leva `dataConsolidacao` (só `periodoApuracao` `201901`).
- Saída: `detalhamento.valores` com `principal`, `multa`, `juros`, `total`; `periodoApuracao` pode ser "Diversos" "no
  caso de mais de um período acumulado"; `composicao[]` por tributo (INSS, ICMS, ISS).
- Retorno de exemplo ([link](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/exemplos/retorno_gerar_das/)),
  PA `201901`, requisição sem `dataConsolidacao`: `principal` 55.90, `multa` 11.18, `juros` 10.71, `total` 77.79,
  `dataVencimento` `20190220`. Ou seja, no exemplo oficial um PA antigo sai reajustado sem passar data.
- Mensagens ([PGMEI Mensagens](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/mensagens/)),
  literais (HTTP entre parênteses):
  - `EntradaIncorreta-PGMEI-MSG_23030` "Parâmetro de entrada inválido." com detalhamento "Data da Consolidação inválida
    ou anterior à data atual;", "Período Apuração Inválido;", "Período de Apuração futuro;", "Período de Apuração
    decadente;". Ação: "Efetuar nova tentativa com os parâmetros corretos." (400)
  - `Aviso-PGMEI-MSG_23004` "Taxa Selic ainda não cadastrada. Favor informar uma data para pagamento dentro do mês
    atual." Ação: "Informar data válida." (200)
  - `Aviso-PGMEI-MSG_23018` "Já foi efetuado pagamento para este PA. Não será gerado DAS." (200)
  - `EntradaIncorreta-PGMEI-MSG_23015` declaração anual (DASN-SIMEI) não entregue; ação "Transmitir DASNSIMEI antes de
    realizar esta operação." (200)
  - `Aviso-PGMEI-MSG_23017` "Não foi emitido DAS pois o limite mínimo de R$ 10,00 não foi atingido." (200);
    `Aviso-PGMEI-MSG_A0009` valores acumulados abaixo de R$ 10,00 (200)
  - `Aviso-PGMEI-MSG_23019` "Não há DAS a ser emitido" (200)
  - `Aviso-PGMEI-MSG_A0001` PA parcelados, "devem ser pagos por meio de DAS gerado no aplicativo de parcelamento" (200)
  - `Aviso-PGMEI-MSG_13011` "Não é permitida a emissão do DAS. Débito enviado para inscrição em Dívida Ativa." (200);
    `MSG_13012` DAS emitido só com o que está em cobrança na RFB (200)
  - `Erro-PGMEI-MSG_23099` "A apuração anterior ainda está em processamento." (500); "enviar uma única requisição por
    vez para um determinado CNPJ e ano-calendário"
  - `MSG_A0010` e `MSG_A0005`: apuração anterior divergente (200), exigem nova apuração dos períodos indicados.
- `GERARDASCODBARRA22` ([página](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/servicos/gerar_das_cod_barras/)):
  mesma entrada (`periodoApuracao` SIM, `dataConsolidacao` NÃO), devolve só código de barras, sem PDF.

### Inferência

- "Data da Consolidação inválida ou anterior à data atual" sugere que a data tem de ser >= hoje; se "hoje" conta como
  "anterior à data atual" é **NÃO CONFIRMADO** (a frase literal deixa "igual a hoje" fora do "anterior", INFERÊNCIA
  de que hoje passa).
- `MSG_23004` indica que, quando a Selic do mês ainda não saiu, a consolidação só vale com data dentro do mês corrente
  (não dá para consolidar para mês futuro nessa janela).
- MEI vencido sai reajustado (multa + juros) e pode acumular períodos ("Diversos"), por INFERÊNCIA do exemplo e do
  campo `periodoApuracao`.

### NÃO CONFIRMADO

- Limite de "decadente" (quantos anos para trás).
- Se o DAS consolidado "Diversos" é gerado quando se pede um PA e há outros em atraso, ou só o PA pedido.

## 3. Parcelamento (PARCSN, PARCMEI, PERTSN, PERTMEI, RELPSN, RELPMEI)

### Fatos (emissão)

- Os seis serviços de emissão têm o mesmo desenho: entrada única `parcelaParaEmitir`, "Ano e mês da parcela para emitir
  o DAS", Número (AAAAMM), SIM; saída `docArrecadacaoPdfB64`, "PDF DAS em formato base 64" (PARCSN `GERARDAS161`,
  PARCMEI `GERARDAS201`, PERTSN `GERARDAS181`, PERTMEI `GERARDAS221`, RELPSN `GERARDAS191`, RELPMEI `GERARDAS231`).
- Nenhuma das seis páginas (atualizadas em "10 de abril de 2026") contém as palavras atraso, multa, juros, reajuste,
  vencida nem consolidação. **Não há campo de data** (nem `dataConsolidacao`) em nenhuma.
- A saída da emissão é só o PDF: **o valor da guia não vem em campo estruturado** (diferente do PGDASD/PGMEI).
- Consulta de parcelas (`PARCELASPARAGERAR162/202/182/222/192/232`, lidas PARCSN, PARCMEI, PERTSN, PERTMEI, RELPSN,
  RELPMEI): "Esta consulta retorna uma lista contendo os números das parcelas disponíveis para geração do DAS." Entrada:
  "Não há necessidade de parâmetro de entrada para este serviço." e "Serão consultadas todas as parcelas para o
  parcelamento ativo do contribuinte." Saída `listaParcela[]` com `parcela` ("Número da parcela", AAAAMM) e `valor`
  ("Valor da parcela"). Não há campo de vencimento, de valor atualizado nem de data.
- Consultar Parcelamento (`OBTERPARC164`, PARCSN) traz `DetalhesConsolidacao` com `saldoDevedorOriginal`,
  `valorAtualizado` e `vencimento` (AAAAMMDD) e `DemonstrativoPagamento` com `vencimentoDoDas`, `dataDeArrecadacao`,
  `valorPago`. A página não define `valorAtualizado` (por parcela ou do parcelamento) nem separa juros e multa.
- Introdução do PARCSN/PERTSN: "permitem a realização de parcelamento ou reparcelamento de débitos apurados ... que
  estejam vencidos e em cobrança na Receita Federal do Brasil." (trata do débito parcelado, não da parcela atrasada).
- Mensagens (literais, em todas as seis modalidades, salvo o que for dito):
  - `ER_N005` (Aviso): "O DAS da parcela do mês corrente só pode ser emitido a partir do dia {}." Ação: reenviar a
    partir do dia indicado.
  - `ER_N006` (Aviso): "A parcela {0} está indisponível para impressão devido a um dos seguintes motivos:", com três
    motivos: parcela não existe no parcelamento, já tem pagamento, ou é de mês futuro ainda não disponível.
  - `ER_N008` (Aviso): "Não foram encontradas parcelas para emissão."
  - **Limite de parcelas**: "O Integra Contador Parcelamento possui o limite de 6 parcelas e este parcelamento possui
    {0} parcelas." Código `ER_N015` (EntradaIncorreta) no PARCSN e no PARCMEI; **`ER_N016` no PERTSN, PERTMEI, RELPSN e
    RELPMEI** (nesses, `ER_N015` é a mensagem "Informe a parcela {0} na requisição para obter o documento de
    arrecadação da primeira parcela."; no PARCSN e PARCMEI essa é `ER_N014`; no RELPMEI a leitura apontou `ER_N015` para
    a primeira parcela e `ER_N016` para o limite). Aparece só em "Consultar Parcelas Disponíveis para Impressão" e
    "Emitir Documento de Arrecadação", HTTP 400. A coluna de ação diz que quem tem sete ou mais parcelas em aberto
    ("vencidas ou a do mês corrente ainda não quitada") deve emitir pelo Simples Nacional ou e-CAC.
  - `ER_E001` "Não há parcelamento ativo para o contribuinte."; `ER_N013` pedido aguardando pagamento da 1a parcela;
    `ER_N003` sem saldo devedor; `ER_N004` reconsolidado (portal/e-CAC); `ER_N002` parâmetro inválido.
- Não existe mensagem de atraso, reajuste, multa ou juros em nenhuma das seis páginas de Mensagens.

### Inferência

- A ação do limite define as "parcelas em aberto" como "vencidas ou a do mês corrente ainda não quitada". Isso
  INDICA que parcelas vencidas continuam existindo e continuam sendo emitíveis pela API (senão não contariam como
  "em aberto" para o limite), mas não diz que o PDF sai atualizado.
- Como `ER_N005` só limita a parcela do **mês corrente**, parcelas de meses passados não esbarram nela, e como
  `ER_N006` só recusa "inexistente, paga ou futura", parcela vencida em aberto **não é recusada** pelos critérios
  publicados. Isso é INFERÊNCIA do catálogo de mensagens.
- Como não há campo de data na emissão e a consulta devolve só `valor`, não há como pedir ao Serpro um valor "para uma
  data". Se a guia vem reajustada ou com valor original é a dúvida principal; a documentação não responde.
- O campo `valor` da consulta de parcelas pode ser o valor básico da parcela (como `parcelaBasica` em `OBTERPARC164`)
  ou o valor devido hoje; não dá para saber lendo as páginas.

### NÃO CONFIRMADO

- Se a guia de parcela vencida vem com valor original ou com acréscimo (multa/juros): prova na seção 6.
- Se `valor` da consulta (`PARCELASPARAGERAR*`) já é o valor atualizado.
- Se a contagem de 6 parcelas é do parcelamento inteiro (texto da mensagem) ou das em aberto (texto da ação).
- Se o código de erro ER_N015/ER_N016 é, de fato, trocado entre modalidades, ou se é artefato da documentação (as
  páginas das seis foram lidas por resumo; conferir com a chamada real).
- Os exemplos de retorno de parcelamento (`exemplos/retorno_*`) deram erro 500 e não foram lidos.

## 4. Procuração exigida (tabela Serviços x Procurações)

Fonte: [Serviços x Procurações](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/servicos_vs_procuracoes/).
Introdução literal: "Existem serviços que exigem a procuração eletrônica quando o autor do pedido de dados não é o
próprio contribuinte." Legenda: "n/a" = "não se aplica".

| Serviço | idServico | Cód. procuração (e-CAC) | Nome do serviço na procuração |
|---|---|---|---|
| PGDASD Gerar DAS | `GERARDAS12` | 00146 | PGDAS-D - a partir de 01/2018 |
| PGMEI Gerar DAS (PDF) | `GERARDASPDF21` | n/a | n/a |
| PGMEI Gerar DAS (código de barras) | `GERARDASCODBARRA22` | n/a | n/a |
| PARCSN | `GERARDAS161`, `PARCELASPARAGERAR162`, `PEDIDOSPARC163`, `OBTERPARC164`, `DETPAGTOPARC165` | 00076 e 00188 | 00076 Parcelamento de Débitos do Simples Nacional; 00188 Solicitar, acompanhar e emitir DAS de parcelamento |
| PARCMEI | `GERARDAS201` ... `DETPAGTOPARC205` | 00134 | Parcelamento - Microempreendedor Individual |
| PERTSN | `GERARDAS181` ... `DETPAGTOPARC185` | 00149 e 10011 | Programa Especial Regularização Tributária - PERT-SN |
| PERTMEI | `GERARDAS221` ... `DETPAGTOPARC225` | 00152 e 10012 | Programa Especial de Regularização Tributária - PERT-MEI |
| RELPSN | `GERARDAS191` ... `DETPAGTOPARC195` | 00210 e 10036 | Parcelar dívidas do SN pela LC 193/2022 (RELP) |
| RELPMEI | `GERARDAS231` ... `DETPAGTOPARC235` | 00209 e 10035 | Parcelar dívidas do MEI pela LC 193/2022 (RELP) |

- FATO: nas linhas com dois códigos (PARCSN, PERTSN, PERTMEI, RELPSN, RELPMEI), a tabela lista os dois na mesma célula;
  a página não diz se são alternativos (qualquer um basta) ou cumulativos (os dois são exigidos). NÃO CONFIRMADO.
- FATO: na tabela lida, o PGDASD só tem as linhas 1.1 a 1.6 (`TRANSDECLARACAO11`, `GERARDAS12`, `CONSDECLARACAO13`,
  `CONSULTIMADECREC14`, `CONSDECREC15`, `CONSEXTRATO16`). `GERARDASCOBRANCA17`, `GERARDASPROCESSO18` e o DAS avulso
  **não constam** da tabela (nem existem linhas para os idServico 17 e 18 do PGDASD). Procuração desses: NÃO CONFIRMADO.
- INFERÊNCIA: PGMEI "n/a" é consistente com o MEI ter, via Integra Contador, acesso sem procuração do PGMEI, mas a
  introdução diz que a procuração é exigida "quando o autor do pedido de dados não é o próprio contribuinte". Que o
  escritório consiga emitir DAS de MEI de um cliente sem procuração é **NÃO CONFIRMADO**; prova: chamar `GERARDASPDF21`
  com um CNPJ de MEI de teste sem procuração e ver se volta 200 ou erro de autorização. A Autenticação do Procurador
  (`AUTENTICAPROCURADOR`) é outro caminho, não lido aqui.

## 5. O que o gateway precisaria aceitar (parâmetros novos)

Estado atual (`obrigacoes-fiscais-serpro.gateway.ts`, linhas 128-175): `buscarDas(cnpj)` chama `PGDASD/GERARDAS12` só com
`periodoApuracao` = mês anterior (não chama PGMEI/`GERARDASPDF21`); `buscarGuiasParcelamento` chama
`PARCELASPARAGERAR162/202` e `GERARDAS161/201` só com `parcelaParaEmitir`; regimes só PARCSN e PARCMEI (sem PERT/RELP);
o schema do DAS só lê `valores.total`; o schema de emissão de parcela só lê o PDF.

Mudanças que a documentação sustenta (nenhuma é obrigatória até a prova do trial):

1. `buscarDas` com `periodoApuracao` explícito (hoje fixo em `mesAnterior`), para pedir PA atrasado; opcional
   `dataConsolidacao` (AAAAMMDD) repassado ao `GERARDAS12`. Para "valor de hoje", **omitir** o campo.
2. Ramo MEI: `PGMEI/GERARDASPDF21` com `periodoApuracao` e `dataConsolidacao` opcionais (hoje o gateway só emite
   PGDASD).
3. Ler também `valores.multa`, `valores.juros`, `dataLimiteAcolhimento` do DAS (o schema atual descarta tudo menos
   `total`), para o sistema mostrar o que o Serpro cobrou e a validade da guia.
4. Parcelamento: nenhum parâmetro de data existe na API; o gateway só pode escolher a `parcelaParaEmitir` (hoje percorre
   `listaParcela`, que já inclui as atrasadas se a API as listar). Se a prova mostrar que a guia vem com valor
   original, o reajuste teria de vir de outra via (fora desta pesquisa).
5. Tratar como recusa esperada, não como falha: `MSG_23030` (HTTP 400, data/período inválido), `MSG_23004` (Selic
   pendente, tentar com data do mês atual), `MSG_23018` (já pago), `MSG_23017`/`MSG_A0009`/`MSG_ISN_066` (abaixo de R$
   10,00), `ER_N005` (tentar de novo no dia indicado), `ER_N006` (parcela indisponível) e o limite de 6 parcelas
   (`ER_N015`/`ER_N016`, HTTP 400, usar a web).
6. Se o escopo incluir PERTSN, PERTMEI, RELPSN e RELPMEI: ids na seção 3, mesma estrutura de chamada que o PARCSN, com
   as procurações da seção 4.

## 6. Prova a fazer no ambiente de teste do Serpro (trial)

1. `GERARDAS12` num CNPJ do trial com PA vencido e declarado: (a) sem `dataConsolidacao`; (b) com data de hoje; (c)
   com data futura no mesmo mês; (d) com data passada. Registrar `valores.multa`, `valores.juros`, `total`,
   `dataVencimento`, `dataLimiteAcolhimento` e a mensagem. Confirma se "Data futura" exclui hoje e se o valor sem
   data já vem consolidado em hoje.
2. O mesmo para `GERARDASPDF21` (PA vencido de MEI) e para um PA muito antigo (o limite de "decadente" não está na documentação) para ver a mensagem
   `MSG_23030`; medir se o MEI sem procuração é atendido.
3. Em PARCSN e PARCMEI (e, se o escopo pedir, PERT e RELP): com um parcelamento que tenha parcela vencida em aberto,
   chamar `PARCELASPARAGERAR*` (a parcela vencida aparece? qual `valor`?) e `GERARDAS*` para ela; decodificar o PDF e
   comparar o valor impresso com `valor` da consulta e com o valor básico da parcela em `OBTERPARC*`. Responde se a
   guia vem reajustada.
4. Ainda no parcelamento: forçar `ER_N005` (parcela do mês corrente cedo demais), `ER_N006` (paga, inexistente, futura)
   e o limite (parcelamento com 7 parcelas ou mais), anotando o código real devolvido (015 ou 016).
5. Conferir, na resposta real, se os dois códigos de procuração por serviço (ex.: 00076 e 00188) são alternativos:
   testar com uma procuração só com um deles.
6. Verificar o `GERARDASAVULSO` e `GERARDASCOBRANCA17`/`GERARDASPROCESSO18` quanto à procuração (não constam da
   tabela).

## Resumo por serviço (10 linhas)

1. PGDASD `GERARDAS12`: devolve multa e juros no exemplo oficial; `dataConsolidacao` (AAAAMMDD, opcional, "Data futura"); procuração 00146.
2. PGMEI `GERARDASPDF21`: exemplo oficial já vem com multa e juros; `dataConsolidacao` opcional, "inválida ou anterior à data atual" recusada (400); procuração n/a.
3. "Futura" confirmado literal só no PGDASD; "hoje" aceito ou não: NÃO CONFIRMADO em ambos (omitir o campo = hoje, por analogia).
4. Parcelamento (PARCSN, PARCMEI, PERTSN, PERTMEI, RELPSN, RELPMEI): sem campo de data, só `parcelaParaEmitir`; reajuste NÃO CONFIRMADO (nenhuma menção a multa ou juros).
5. Consulta de parcelas: só `parcela` e `valor`, sem vencimento nem "atualizado"; `ER_N005` só vale para o mês corrente; `ER_N006` recusa inexistente, paga e futura.
6. Limite de 6 parcelas: `ER_N015` (PARCSN, PARCMEI) e `ER_N016` (demais), HTTP 400, "sete ou mais em aberto (vencidas...)" vai para a web.
7. Procuração: PARCSN 00076 e 00188; PARCMEI 00134; PERTSN 00149 e 10011; PERTMEI 00152 e 10012; RELPSN 00210 e 10036; RELPMEI 00209 e 10035.
8. GERARDASAVULSO/COBRANCA17/PROCESSO18 existem, mas fora da tabela de procurações: NÃO CONFIRMADO.
9. Gateway: aceitar `periodoApuracao` explícito, `dataConsolidacao` opcional, ramo PGMEI, e ler `multa`, `juros`, `dataLimiteAcolhimento`.
10. Prova no trial: PA vencido com e sem `dataConsolidacao` (hoje, futura, passada), e parcela vencida em PARCSN/PARCMEI com o PDF decodificado.
