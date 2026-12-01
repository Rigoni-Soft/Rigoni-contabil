# Pesquisa: listar os meses em atraso do Cliente no Serpro com poucas chamadas (#375)

Mapa wayfinder #374. Fontes: somente a documentação oficial do Integra Contador (API Center do Serpro), lida em
30/11/2026. A Loja Serpro respondeu HTTP 403 ao acesso automatizado (duas URLs), então a tabela de preços por faixa
**não foi lida**. Ponto de partida: `docs/pesquisa/serpro-api.md` (autenticação, procuração, custo em geral) e
`docs/pesquisa/serpro-guia-parcelamento.md`. Convenção: **FATO** = escrito na página citada; **INFERÊNCIA** = leitura
nossa; **NÃO CONFIRMADO** = a documentação não diz, vira prova no trial.

## Fontes

- [Soluções e serviços (índice)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/)
- [PGDAS-D — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/)
- [PGDAS-D — Consultar declaração por ano/PA (CONSDECLARACAO13)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/consultar_declaracao_por_ano_pa/)
- [PGDAS-D — Consultar extrato do DAS (CONSEXTRATO16)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/consultar_extrato_do_das/)
- [PGDAS-D — Gerar DAS (GERARDAS12)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/servicos/gerar_das/)
- [PGDAS-D — Mensagens](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/mensagens/)
- [PGMEI — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/)
- [PGMEI — Gerar DAS (GERARDASPDF21)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/servicos/gerar_das/)
- [PGMEI — Consultar dívida ativa (DIVIDAATIVA24)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/servicos/consultar_divida_ativa/)
- [PGMEI — Mensagens](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/pgmei/mensagens/)
- [SITFIS — introdução](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sitfis/sitfis/), [Solicitar (SOLICITARPROTOCOLO91)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sitfis/sitfis/servicos/apoiar_relatorio/), [Emitir (RELATORIOSITFIS92)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sitfis/sitfis/servicos/emitir_relatorio/), [Cache](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sitfis/sitfis/cache/), [Tempo de espera](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sitfis/sitfis/tempo_espera/)
- [Serviços x Procurações](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/servicos_vs_procuracoes/)
- [Timeout](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/timeout/)
- [Códigos de retorno (o que é bilhetado)](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/codigos_retorno/)
- [FAQ](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/faq/)

## Fatos por serviço

### Simples Nacional (PGDAS-D)

- **CONSDECLARACAO13** (`idSistema PGDASD`, versão "1.0"). Entrada: `anoCalendario` (AAAA) **ou** `periodoApuracao`
  (AAAAMM); a mensagem MSG_ISN_006 diz "Informe apenas um parâmetro de consulta" e a MSG_ISN_007 "Informar
  anoCalendario ou periodoApuracao".
- Saída: `DeclaracoesEntregues` com `periodos[]` (na consulta por ano), cada `periodo` com `periodoApuracao` (AAAAMM) e
  `operacoes[]`. Cada operação traz `tipoOperacao` (declaração original, retificadora, geração de DAS, DAS avulso, DAS
  medida judicial, DAS cobrança), `indiceDeclaracao` (`numeroDeclaracao`, `dataHoraTransmissao`, `malha`) e
  `indiceDas` (`numeroDas`, `dataHoraEmissaoDas`, **`dasPago`** boolean "indica se houve pagamento até o momento da
  consulta").
- A página diz que lista "todas as declarações transmitidas" do ano-calendário informado: **uma chamada cobre o ano
  inteiro**. Sem paginação e sem limite de volume descritos. A estrutura de saída é a mesma por ano ou por período.
- **Não há** valor (principal/multa/juros) nem data de vencimento na saída. Só o indicador `dasPago`.
- Exige procuração `00146` ("PGDAS-D - a partir de 01/2018") quando o autor não é o contribuinte.
- Sem declaração: MSG_ISN_005 "Não há declaração transmitida para o período informado" e MSG_ISN_027 "Não há
  declaração transmitida para o parâmetro informado" (a página de mensagens não diz a qual serviço cada uma se aplica
  nem o HTTP; ver NÃO CONFIRMADO).
- **CONSEXTRATO16**: entrada `numeroDas`; saída `numeroDas` + PDF do extrato em base64. Sem situação de pagamento,
  valor nem vencimento descritos. Não serve para listar.
- **GERARDAS12**: entrada `periodoApuracao` (um só, AAAAMM) e `dataConsolidacao` (opcional, AAAAMMDD, "deve ser uma
  data futura"). Saída: PDF base64 + `detalhamento` com `dataVencimento`, `valores` (principal, multa, juros, total),
  `numeroDocumento`, `dataLimiteAcolhimento`. A página não traz regra específica para período em atraso nem diz se
  aceita vários períodos.

### MEI (PGMEI)

- A introdução do PGMEI lista só: apurar e gerar DAS, e "consultar pendências de dívida Ativa". **Não existe serviço
  de consulta de débitos/DAS por período do MEI** (nem de "extrato"); o índice da solução lista apenas Gerar DAS, Gerar
  DAS código de barras, Atualizar benefício e Consultar dívida ativa.
- **DIVIDAATIVA24**: entrada `anoCalendario` (AAAA). Saída: array de `Debito` (`periodoApuracao`, `tributo`, `valor`,
  `enteFederado`, `situacaoDebito`) só dos períodos **inscritos em Dívida Ativa**. Sem débitos: Aviso-PGMEI-25001 "Não
  há débitos em dívida ativa." (HTTP 200). Não lista meses em atraso comuns (ainda não inscritos).
- **GERARDASPDF21**: entrada `periodoApuracao` (um só valor, AAAAMM) e `dataConsolidacao` opcional. Saída: lista `Das`
  com PDF base64 e `detalhamento` (`dataVencimento`, `valores` principal/multa/juros/total). A página não diz quantos
  períodos aceita por chamada. Mensagens de comportamento por mês: MSG_23018 "Já foi efetuado pagamento para este PA.
  Não será gerado DAS." (200); MSG_23019 "Não há DAS a ser emitido" (200); MSG_23030 "Parâmetro de entrada inválido"
  com detalhe "Período de Apuração decadente" ou "Inválido" (400); MSG_13011 "Não é permitida a emissão do DAS. Débito
  enviado para inscrição em Dívida Ativa." (200). Observação do texto original: no campo `periodoApuracao` de
  `detalhamento` pode vir "Diversos" quando há mais de um período acumulado.
- `GERARDASPDF21` e `DIVIDAATIVA24` constam como **sem procuração (n/a)** na tabela Serviços x Procurações.

### SITFIS (relatório de situação fiscal)

- Dois passos: `SOLICITARPROTOCOLO91` (entrada vazia; devolve `protocoloRelatorio` e `tempoEspera` em ms) e
  `RELATORIOSITFIS92` (entrada `protocoloRelatorio`; devolve `pdf` base64 com status 200, ou `tempoEspera` com 202).
  Com tempo de espera ainda não vencido o emitir dá 202; vencido e ainda processando dá 204 sem corpo (ETag com o novo
  tempo). O protocolo é cacheado e vale **só no dia** da solicitação (fuso de Brasília); `/emitir` com protocolo ainda
  não usado responde 304.
- O resultado é **PDF**; a documentação lida **não descreve o conteúdo** do relatório (nem se detalha débitos por mês
  de DAS/SN/MEI). Não é dado estruturado para montar uma lista paginada.
- Exige procuração `00002` ("Situação Fiscal do Contribuinte"). Aceita tipo 1 e 2.

### Limite de tempo, volume e cobrança

- **FATO** ([Timeout](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/timeout/)): teto
  síncrono de **30 s** no gateway; faixas por complexidade 3-8 s, 10-20 s, 20-28 s; estouro = HTTP 504 (código
  `...058`) e **não reenviar de imediato** (a operação pode ter concluído; consultar o status antes). Repetir após
  timeout pode acionar proteção e suspender o endpoint (`SUSPENDED`).
- **FATO** ([Códigos de retorno](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/codigos_retorno/),
  [FAQ](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/faq/)): não são bilhetados 204,
  304, 400, 401, 404, 429, 500, 503 e 504, nem qualquer serviço pelos caminhos `/Apoiar` ou `/Monitorar`. O FAQ diz que
  200, 202 e 403 são cobrados. Logo, o `SOLICITARPROTOCOLO91` (apoiar) é gratuito e o `RELATORIOSITFIS92` com 200/202
  é cobrado (INFERÊNCIA para o 202 repetido: cada tentativa 202 conta).
- **Volume/limite de requisições**: a documentação lida não traz limite por contribuinte, por minuto ou por dia
  (NÃO CONFIRMADO; existe o código 429, cujo limite não foi lido).
- **Preço por chamada e faixas**: NÃO CONFIRMADO. A Loja Serpro devolveu 403; a página do catálogo devolveu 500. O que
  já existe em `serpro-api.md` (3 categorias Consulta/Emissão/Declaração, 8 faixas, pós-pago) segue sem valor oficial.
  A categoria de cada serviço (por exemplo, se CONSDECLARACAO13 é "Consulta" e GERARDAS12/GERARDASPDF21 é "Emissão")
  é INFERÊNCIA pelo nome, não lida.

## Estratégia recomendada (INFERÊNCIA a partir dos fatos acima)

**SN (PGDAS-D)**

1. Ao abrir a lista do Cliente: **1 chamada `CONSDECLARACAO13` por ano-calendário** consultado (tipicamente o ano
   corrente; mais um por ano anterior se a tela mostrar histórico). Mês em atraso = período com operação de DAS e
   `dasPago = false`.
2. Meses **sem nenhuma entrada** no retorno = declaração não transmitida (atraso de declaração, não de guia): o
   sistema calcula a lista de meses esperados (do início da obrigação até o mês anterior) e subtrai os que vieram. A
   regra de qual mês é "esperado" e o vencimento (dia 20 do mês seguinte) vêm da regra tributária, não da API:
   NÃO CONFIRMADO na documentação do Serpro, validar com o dono do produto.
3. Valor, multa e juros só existem emitindo o DAS: **1 chamada `GERARDAS12` por mês, sob demanda** (quando o operador
   abre/emite aquela guia), nunca para montar a lista.
4. Cache: guardar o resultado do ano por Cliente (mês/ano consultados e `dasPago`). Meses com `dasPago = true` são
   definitivos (cachear sem expiração, INFERÊNCIA); meses em aberto reconsultar com TTL curto (horas) ou ao abrir a
   tela/ao pedir "atualizar". Não paginar no Serpro: paginar a lista já cacheada no banco.

**MEI (PGMEI)** — não há consulta barata equivalente.

1. `DIVIDAATIVA24` (1 chamada por ano) cobre só o que já foi inscrito em Dívida Ativa.
2. Para os demais meses, o único sinal documentado é `GERARDASPDF21` por mês: 200 + MSG_23018 = pago, MSG_23019 =
   sem DAS, 200 com PDF = devido (INFERÊNCIA: o PDF trouxe vencimento e valores, logo o mês está aberto). Isso é
   **1 chamada por mês de dúvida** (até 12 por ano), cada uma provavelmente categoria Emissão.
3. Reduzir: limitar a janela (mês corrente e poucos anteriores, ou desde o início da atividade do MEI), não reconsultar
   meses já confirmados como pagos, e (se a prova no trial permitir) tentar um único `periodoApuracao` acumulado.
4. Alternativa de custo menor e **não confirmada**: `SITFIS` (1 solicitar gratuito + 1 emitir cobrado por Cliente por
   dia) se o PDF listar débitos por competência; como é PDF sem estrutura documentada, só serviria como sinal de
   "há pendência", não como lista de meses.

**Chamadas por pedido (a lista de um Cliente, janela de 12 meses)**

| Regime | Chamadas | Observação |
|---|---|---|
| SN | 1 (`CONSDECLARACAO13` do ano); 2 se a janela cruza dois anos | + 1 `GERARDAS12` só para o mês cuja guia o operador abrir |
| MEI | 1 (`DIVIDAATIVA24`) + até 12 (`GERARDASPDF21`, uma por mês não confirmado) | cai a poucas chamadas com cache de meses pagos |

**Custo estimado por pedido**: não calculável com fonte oficial (preço por faixa NÃO CONFIRMADO). Em número de
chamadas cobradas: SN 1-2 consultas por pedido da lista (mais 1 emissão por guia aberta); MEI 1 consulta + até 12
emissões no pior caso. Multiplicar pelo valor da faixa na Loja Serpro, a ser lido por quem tem acesso (a ordem de
grandeza de terceiro em `serpro-api.md` seção 5 é não oficial).

## NÃO CONFIRMADO (prova no trial)

1. Se `CONSDECLARACAO13` por ano devolve, para um mês com declaração transmitida mas **sem DAS emitido** ou DAS
   emitido e vencido, `indiceDas` preenchido; e se `dasPago` cobre pagamento por outros meios (DAS pago sem emissão
   pelo sistema, parcelamento, compensação).
2. Qual resposta (HTTP e mensagem) o `CONSDECLARACAO13` dá a um ano sem declaração (MSG_ISN_005/027 como erro 400 ou
   aviso 200; se 400, não é bilhetado, se 200, sim).
3. Se uma chamada por ano tem limite de itens/tamanho de resposta em Cliente com histórico longo, e seu tempo de
   resposta frente ao teto de 30 s.
4. Categoria tarifária e preço de cada serviço (CONSDECLARACAO13, GERARDAS12, GERARDASPDF21, DIVIDAATIVA24,
   RELATORIOSITFIS92) e se erro 403 por falta de procuração é cobrado (a FAQ diz que sim).
5. Se `GERARDASPDF21` aceita acumular vários períodos (campo `composicao`, "Diversos") e se serve para sondar mês
   pago/aberto sem efeito colateral; comportamento para meses em atraso (a mensagem MSG_23030 "decadente" aparece para
   quais períodos).
6. Conteúdo do PDF do SITFIS (se lista débitos por competência de SN e MEI) e se ele é a melhor opção para MEI.
7. Limites de requisições (429), por contribuinte e total, e se sondar 12 meses de MEI por Cliente em lote esbarra neles.
8. Se o ambiente de demonstração (menu "Demonstração/Cenários": CAIXAPOSTAL, DEFIS, SITFIS) cobre PGDASD e PGMEI: as
   páginas devolveram HTTP 500 e não foram lidas; a página do SITFIS cita CNPJs de teste, que não cobrem os demais.
