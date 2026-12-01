# Pesquisa: emissão de DARF (mês atual e atrasado) pelo Integra-SICALC

> Referente à issue #377 (mapa #374). Fonte: só a documentação oficial do Integra Contador
> (`apicenter.estaleiro.serpro.gov.br`), lida em 30/11/2026. Complementa `serpro-api.md`
> (autenticação, procuração em geral, custo geral). Nenhum segredo nem dado de cliente real.
>
> Convenção: **FATO** = está na página citada. **INFERÊNCIA** = conclusão nossa, não escrita
> na documentação. **NÃO CONFIRMADO** = a documentação lida não responde.
>
> Base das URLs: `B = https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sicalc/`
> (os links da página de índice são relativos a `B`, então as páginas do SICALC ficam em `B + sicalc/...`).

## 1. Os quatro serviços

| idServico | Tipo no catálogo | O que faz |
|---|---|---|
| `CONSOLIDARGERARDARF51` | Emitir | consolida e emite o DARF em PDF |
| `CONSULTAAPOIORECEITAS52` | Apoiar | diz quais campos a receita exige e se ela permite código de barras |
| `GERARDARFCODBARRA53` | Emitir | consolida e devolve código de barras (e Pix) |
| `CONSOLIDAR54` | Consultar | consolida (calcula acréscimos) sem emitir DARF |

FATO (catálogo): `https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/catalogo_de_servicos/`
(linhas 5.1 a 5.4; 5.4 descrito como "Realiza a consolidação do débito com cálculo dos
acréscimos legais, mas sem emitir o DARF").

FATO: `idSistema` = `SICALC`, `versaoSistema` = `"2.9"` nas três páginas de serviço.
Chamada via Integra Contador, `POST`, corpo JSON com `contratante`, `autorPedidoDados`,
`contribuinte`, `pedidoDados`; só aceita contribuinte tipo 1 (CPF) ou 2 (CNPJ) (`B + sicalc/`).
O campo `dados` de `pedidoDados` é um JSON serializado como texto (com escape), na ida e na volta.

**CONSOLIDAR54**: existe no catálogo e no changelog ("1.1.0 (2026-02-10): Added the CONSOLIDAR54
service", `B + sicalc/changelog/`), mas a página de serviço dele **não foi encontrada** entre os
links do índice (`B` lista só 51, 52 e a de código de barras). Campos, resposta e regras do 54:
**NÃO CONFIRMADO**.

## 2. CONSOLIDARGERARDARF51 (DARF em PDF)

URL: `B + sicalc/servicos/consolidar_emitir_um_darf/`

### FATO: campos de `dados` (entrada)

| Campo | Obrig. | Descrição na página |
|---|---|---|
| `codigoReceita` | Sim | código da Tabela de Receitas da RFB |
| `codigoReceitaExtensao` | Sim | extensão da receita |
| `dataPA` | Sim | `MM/AAAA` (mensal) ou `AAAA` (anual); outros tipos em `dados_de_dominio` (seção 5) |
| `valorImposto` | Sim | valor do imposto (principal) |
| `dataConsolidacao` | Sim | data para a qual o valor é consolidado, ISO 8601 |
| `vencimento` | Não* | ISO 8601; não enviar junto com `cota` |
| `cota` | Não* | número da cota; não enviar junto com `vencimento` |
| `tipoPA` | Não | tipo do período (AN, TR, ME, QZ, DC, SM, DI) |
| `numeroReferencia` | Não* | obrigatório quando a receita exige (ex.: ITR 1070) |
| `uf`, `municipio` | Não | se omitidos pode usar o cadastro; município é código TOM, não IBGE |
| `valorMulta`, `valorJuros` | Não | só para DARF manual |
| `ganhoCapital`, `dataAlienacao` | Não* | obrigatórios para a receita 4600-02 |
| `observacao` | Não | texto impresso no DARF |
| `cno`, `cnpjPrestador` | Não | CNO da obra; CNPJ do prestador (sem descrição na página) |

\* Regra: receita **sem** cota exige `vencimento` e proíbe `cota`; receita **com** cota aceita
`cota` ou `vencimento`.

### FATO: resposta

`status` (200 = "Darf gerado com sucesso"), `mensagens[]` (`codigo`, `texto`) e `dados` (texto JSON):
- `consolidado`: `valorPrincipalMoedaCorrente`, `valorMultaMora`, `percentualMultaMora`,
  `valorJuros`, `percentualJuros`, `termoInicialJuros`, `valorTotalConsolidado`,
  `dataArrecadacaoConsolidacao`, `dataValidadeCalculo`.
- `darf`: PDF em Base64; `numeroDocumento`; `qrCode` (código Pix) citado na descrição.

Exemplo oficial (`B + sicalc/exemplos/retorno_consolidar_emitir_um_darf_pj/`, valores da
própria página, com vírgulas faltando no JSON impresso): receita 0220-01, `tipoPA` TR,
`dataPA` 04/2021, cota 1, principal 1000,00, consolidação 2022-08-08 -> multa 200,00 (20,00%),
juros 66,00 (6,60%) desde 2022-02-01, total 1266,00, validade do cálculo até 2022-08-31.

### FATO: regras de data e validações

- Datas de consolidação em feriado ou fim de semana "podem ser rejeitadas" (página do 51 e do 53).
- Valores respeitam limites máximos; mensagem oficial: total consolidado não pode passar de
  R$ 999.999.999,99 (`B + sicalc/mensagens/`).
- Código de município IBGE gera erro 400.
- Mensagens de entrada incorreta (`B + sicalc/mensagens/`) incluem: "Darf fora de validade",
  "A data de consolidação é anterior/posterior ao limite", "O valor total não pode ser inferior
  a R$10,00", "O valor total da quota não pode ser inferior a R$50,00. O valor total da quota
  única não pode ser inferior a R$10,00", "A receita não permite o uso por pessoa jurídica/física",
  "Receita de uso por matriz", "Emissão exclusiva pelo Banco do Brasil/Caixa", "Informe o valor
  da multa, juros e/ou encargos DL-1.025/69" (DARF manual), "Número de referência não foi informado".
- Inconsistência da própria documentação: `dataAlienacao` aparece como boolean mas descrito como
  data ISO 8601; o exemplo do código de barras traz `percentualJuros` divergente (283 e 25.83).
  Tratar o contrato como a confirmar em homologação.

## 3. CONSULTAAPOIORECEITAS52 (apoio de receitas)

URL: `B + sicalc/servicos/apoio_consulta_receitas_do_sicalc/`

- FATO: entrada é só `codigoReceita` (string, obrigatório) em `dados`. Ou seja, **consulta por
  código de uma receita; não há listagem de todas as receitas** (INFERÊNCIA: a página só
  documenta consulta por código; não há serviço de listagem descrito).
- FATO: resposta `receita` com `codigoReceita`, `descricaoReceita` e `extensoes[]`. Cada extensão
  traz três grupos, nesta ordem:
  - `obrigatorios` (booleanos): `codigoReceita`, `codigoReceitaExtensao`, `cota`, `dataConsolidacao`,
    `dataPA`, `referencia`, `tipoPA`, `valorImposto`, `vencimento`;
  - `opcionais`: `cno`, `cnpjPrestador`, `dataAlienacao`, `ganhoCapital`, `municipio`, `observacao`,
    `referencia`, `uf`, `valorJuros`, `valorMulta`;
  - `informacoes`: `calculado`, `codigoBarras`, `exigeMatriz`, `manual`, `pf`, `pj`, `vedaValor`,
    `criacao`, `descricaoReceitaExtensao`, `descricaoReferencia` (o exemplo mostra também
    `tipoPeriodoApuracao` e `extincao`).
- FATO: a página manda usar este serviço **antes** dos de consolidar/gerar, para saber se a receita
  existe e quais campos exige. Status 404 = receita inexistente.
- FATO (exemplo, `B + sicalc/exemplos/retorno_apoio_consulta_receitas_do_sicalc/`): receita 6106
  "Simples - Pagamento de Micro Empresa e Empresa de Pequeno Porte", extensões 1 e 2, ambas com
  `extincao` 2007-06-30 (o exemplo é só ilustrativo de formato).
- INFERÊNCIA: `pf`/`pj` e `vedaValor` permitem ao sistema validar tipo de contribuinte e se o valor
  pode ser informado; `calculado`/`manual` indicam se multa/juros são calculados ou digitados.
  A página não define esses campos. Significado exato: NÃO CONFIRMADO.

## 4. GERARDARFCODBARRA53 (código de barras e Pix)

URL: `B + sicalc/servicos/consolidar_emitir_codbarras/`

- FATO: mesma entrada do 51. Resposta: `consolidado` (igual ao do 51), `codigoDeBarras`
  (`codigo44`, `campo1ComDV` a `campo4ComDV`), `numeroDocumento`, `qrCode` (código Pix).
- FATO: código de barras e Pix só saem se a receita/extensão estiver habilitada; "essa decisão
  cabe exclusivamente à Receita Federal". Verificar com o 52 (`informacoes.codigoBarras`).
- FATO: o QR Pix depende de instituição financeira parceira; se indisponível, vem só o código de
  barras com `Aviso-SICALC-001` ("Não foi possível emitir o qrCode, a instituição financeira não
  retornou o código do Pix"); orientação: acionar a emissão de novo se o Pix for necessário.
- FATO: o 51 devolve PDF; o 53 não devolve PDF (a resposta documentada não tem campo de PDF).
  O PDF do 51 pode conter o QR code (exemplo "Emitir um DARF de pessoa jurídica com QR code",
  `B + sicalc/exemplos/retorno_consolidar_emitir_um_darf_pj_qrcode/`; conteúdo dessa página
  **não lido**).

## 5. Dados de domínio e mensagens

FATO (`B + sicalc/dados_de_dominio/`): `tipoPA`: AN anual, TR trimestral, ME mensal, QZ quinzenal,
DC decendial, SM semanal, DI diário. Formato de `dataPA`: anual `aaaa`; trimestral trimestre/ano
(01 a 04); mensal `mm/aaaa`; quinzenal `quinzena/mm/ano`; decendial `decêndio/mm/ano`; semanal
`semana/mm/aaaa`; diário `dd/mm/aaaa`. Município: enviar sem dígito verificador (9701-2 vira 9701).
`numeroReferencia`: ITR 1070-01 NIRF numérico; 1070-02 NIRF/CIB alfanumérico.

FATO (`B + sicalc/mensagens/`): famílias `[EntradaIncorreta-SICALC]` (revisar o JSON),
`[Erro-SICALC]` (falha interna ou indisponibilidade, "reportar ao Serpro"), `[Aviso-SICALC-001]`.
Sucesso do 52 vem como `[Sucesso-SICALC]` ("Requisição efetuada com sucesso.").

## 6. O que o Serpro calcula e o que não calcula

- FATO: multa de mora e juros são calculados pelo serviço, e o retorno informa percentuais,
  valores, termo inicial dos juros e validade do cálculo. A fórmula/legislação (taxa Selic,
  teto de 20% etc.) **não está na página**: NÃO CONFIRMADO (o exemplo mostra 20% de multa).
- FATO: `valorImposto` é **entrada obrigatória**. O SICALC não o descobre: nenhuma página lida
  traz serviço que informe o principal devido. O 54 (CONSOLIDAR54) também parte do débito
  informado, pela descrição do catálogo ("consolidação do débito").
- INFERÊNCIA: o valor do imposto vem de fora do SICALC, de quem apura (declaração, apuração do
  escritório, notificação, cálculo do contador). Para o Simples Nacional, o DAS tem fluxo próprio
  (PGDAS-D), não DARF; ver `serpro-api.md`.
- FATO: para receitas "manuais" é possível enviar `valorMulta` e `valorJuros`; para as demais a
  multa e juros vêm do cálculo ("A multa não deve ser informada para esta receita").
- Mês atual x atrasado: FATO só há um mesmo serviço; atraso = `dataConsolidacao` posterior ao
  vencimento. INFERÊNCIA: no mês corrente em dia, `dataConsolidacao` = data do pagamento
  pretendido (dia útil) e multa/juros vêm zerados; atrasado, o serviço aplica multa e juros até
  `dataConsolidacao`. Comportamento com data anterior ao vencimento e sem atraso: NÃO CONFIRMADO.
- FATO: `dataValidadeCalculo` indica até quando o DARF/cálculo vale; depois disso, "Darf fora de
  validade" (mensagem de entrada incorreta). Reemitir com nova `dataConsolidacao`.

## 7. Procuração

- FATO (`.../pt/servicos_vs_procuracoes/`): as linhas 5.1, 5.2 e 5.3 do SICALC têm "Cód. Procuração"
  e "Nome do Serviço (procuração eCAC)" = `n/a` ("não se aplica"). A página explica que alguns
  serviços exigem procuração eletrônica "quando o autor do pedido de dados não é o próprio
  contribuinte". A linha 5.4 (CONSOLIDAR54) **não foi conferida** nessa tabela: NÃO CONFIRMADO.
- INFERÊNCIA: o SICALC dispensa procuração e-CAC para emitir DARF, pois a tabela não lista código.
  Isso é diferente do PGDAS-D/parcelamento (ver `serpro-api.md`). Confirmar em homologação com
  um CNPJ sem procuração, porque a ausência de exigência na tabela não garante o comportamento real.
- FATO: autenticação com certificado e-CNPJ do escritório e `Role-Type: TERCEIROS`
  (`serpro-api.md` seção 2). NÃO CONFIRMADO se `autorPedidoDados` = escritório e `contribuinte` =
  cliente é aceito sem qualquer outro vínculo; o exemplo PJ da página usa o mesmo número nos três.

## 8. Custo e limites

- Custo: NÃO CONFIRMADO para o SICALC. A página de preços da Loja Serpro respondeu 403 e o
  catálogo não traz preço. FATO (catálogo): os tipos são Emitir (51, 53), Apoiar (52), Consultar (54).
  O modelo geral de faixas por categoria (Consultas, Emissão, Declaração) está em `serpro-api.md` §5
  (fonte da Loja, a reconfirmar). INFERÊNCIA: cada DARF custa uma chamada de Emissão (51 ou 53), mais
  eventualmente uma de apoio (52) e uma de consulta (54); se o cálculo e a emissão forem separados,
  são duas chamadas. A categoria de cobrança do "Apoiar" (52) é NÃO CONFIRMADO.
- Limites de taxa (requisições/s), tamanho e timeout: NÃO CONFIRMADO. O catálogo cita uma página
  "Timeout" separada, não lida. FATO: token expira com 401, repetir autenticação (`quick_start`).
- Limites de negócio (FATO, mensagens): total consolidado máximo R$ 999.999.999,99; mínimo R$ 10,00
  (cota: R$ 50,00; cota única: R$ 10,00).

## 9. O que o sistema precisa coletar de uma pessoa para emitir um DARF

Mínimo obrigatório por DARF (FATO, seção 2):
1. Cliente (CNPJ ou CPF, tipo 1 ou 2), que vira `contribuinte`.
2. **Código da receita** e **extensão** (ex.: `0220-01`).
3. **Período de apuração** (`dataPA`) e, quando fizer sentido, o `tipoPA`.
4. **Valor do imposto** (principal).
5. **Data de consolidação** (data em que será pago; dia útil).
6. Vencimento **ou** cota, conforme a receita (o 52 diz qual).
7. Condicionais por receita: número de referência, UF/município (TOM), CNO, CNPJ do prestador,
   ganho de capital e data de alienação (4600-02), observação.

INFERÊNCIA de fluxo: a pessoa escolhe a receita (ou o sistema oferece as do cliente), o sistema chama
o 52 para montar o formulário só com os campos exigidos, e depois chama 51 (PDF) ou 53 (barras/Pix).
Receita, período e valor por cliente não vêm do Serpro: precisam de cadastro ou digitação.

## 10. Pontos NÃO CONFIRMADOS (levar para homologação)

- Página de serviço, campos e resposta do CONSOLIDAR54.
- Linha do CONSOLIDAR54 na tabela Serviços x Procurações.
- Preço por chamada, faixa e categoria de cobrança do SICALC; limites de taxa e timeout.
- Fórmula de multa e juros e comportamento fora do vencimento (antes/depois, fim de semana: rejeita
  ou ajusta a data).
- Conteúdo dos exemplos PF, PJ com QR code e CNPJ alfanumérico (índice lido, páginas não).
- Se existe serviço para listar todas as receitas (só há consulta por código).
- Se o DARF de contribuinte sem procuração funciona na prática.
