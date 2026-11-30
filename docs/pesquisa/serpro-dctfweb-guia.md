# Pesquisa: guia (DARF) gerada pela DCTFWeb no Integra Contador, do mês atual e atrasada (#383)

Mapa wayfinder #374. Fonte: só a documentação oficial do Integra Contador (API Center do Serpro), lida em
30/11/2026 (rodapé das páginas: 10/04/2026). Complementa `serpro-darf-sicalc.md` (SICALC exige `valorImposto`
de entrada) e `serpro-listar-meses-em-atraso.md` (PGDAS-D/PGMEI/SITFIS), sem repeti-los. Nenhum segredo nem dado
de cliente real.

Convenção: **FATO** = escrito na página citada. **INFERÊNCIA** = conclusão nossa. **NÃO CONFIRMADO** = a
documentação lida não responde (vira prova no trial).

Base das URLs: `D = https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-dctfweb/`
(páginas DCTFWeb em `D + dctfweb/...`, páginas MIT em `D + mit/...`).

## 1. Resposta curta

- Sim: a guia sai **da declaração já transmitida (situação ATIVA)**, sem a pessoa digitar valor nem receita. A
  entrada é só categoria + ano/mês do período de apuração. FATO (seção 2).
- A saída documentada é **só o PDF do DARF em Base64**: não há campos separados de valor, multa, juros, vencimento
  nem código de barras. FATO (seção 3).
- Atrasada **reajustada**: a documentação **não diz com todas as letras**. Há indícios (campo opcional de data de
  acolhimento, mensagem sobre Selic). Por qual data e se é automático: NÃO CONFIRMADO (seção 4).
- **Não há serviço que liste** competências com declaração/guia em aberto na solução DCTFWeb. FATO (seção 6).

## 2. Serviços que geram a guia

| idServico | Tipo | O que faz | Página |
|---|---|---|---|
| `GERARGUIA31` | Emitir | gera o documento de arrecadação de declaração ATIVA | `D + dctfweb/servicos/gerar_guia/` |
| `GERARGUIAANDAMENTO313` | Emitir | gera o documento de arrecadação de declaração EM ANDAMENTO | `D + dctfweb/servicos/gerar_guia_andamento/` |
| `CONSRECIBO32` | Consultar | recibo de transmissão (PDF) | `D + dctfweb/servicos/consultar_recibo/` |
| `CONSDECCOMPLETA33` | Consultar | relatório da declaração completa (PDF) | `D + dctfweb/servicos/consultar_declaracao_completa/` |
| `CONSXMLDECLARACAO38` | Consultar | XML da declaração | `D + dctfweb/servicos/consultar_xml_declaracao/` (não lida) |
| `TRANSDECLARACAO310` | Declarar | transmite a declaração | `D + dctfweb/servicos/entregar_declaracao/` (não lida) |

FATO: lista e tipos no catálogo (`https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/catalogo_de_servicos/`)
e em `D + dctfweb/dados_de_dominio/`. O catálogo traz ainda serviços **"em prospecção"** (não disponíveis):
`CONSRELCREDITO34`, `CONSRELDEBITO35`, `GERARGUIAMAED36`, `CONSNOTIFMAED37`, `APLVINCULACAO39`,
`GERARGUIACOMABATIMENTO311` (guia residual com abatimento de DARF pago antes e DCOMP), `EDITARVALORSUSPENSO312`.

FATO (`D + dctfweb/`): `idSistema` = `DCTFWEB`; chamada por `POST` com JSON (`contratante`, `autorPedidoDados`,
`contribuinte`, `pedidoDados`); `tipo` do contribuinte 1 (CPF) ou 2 (CNPJ). Declaração transmitida = ATIVA; não
transmitida = EM ANDAMENTO. Os serviços de recibo, relatório completo e guia (31) só funcionam em ATIVA. Débitos e
créditos vêm em regra do eSocial e da EFD-Reinf; correção se faz nelas, não na DCTFWeb. Prazo mensal: dia 15 do mês
seguinte ao dos fatos; entrega fora do prazo gera a multa MAED. A solução só vale para quem está nos grupos do
cronograma do eSocial (Portaria SEPRT 1.419/2019).

## 3. GERARGUIA31: entradas e saída

FATO (`D + dctfweb/servicos/gerar_guia/`): `versaoSistema` não está em tabela; os exemplos usam `"1.0"`. O campo
`dados` de `pedidoDados` é um JSON serializado como texto (também na volta).

| Campo (`dados`) | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `categoria` | texto ou número | Sim | nome ou número: GERAL_MENSAL 40, GERAL_13o_SALARIO 41, AFERICAO 44, ESPETACULO_DESPORTIVO 45, RECLAMATORIA_TRABALHISTA 46, PF_MENSAL 50, PF_13o_SALARIO 51 |
| `anoPA` | texto | Sim | ano do período de apuração |
| `mesPA` | texto | Sim, exceto categorias 41 e 51 | mês do período de apuração |
| `diaPA` | texto | Não | só categoria 45 |
| `cnoAfericao` | número | Não | só categoria 44 (obra) |
| `numProcReclamatoria` | texto | Não | só categoria 46 |
| `numeroReciboEntrega` | número | Não | sem ele, usa a declaração mais recente |
| `DataAcolhimentoProposta` | número inteiro `aaaammdd` | Não | ver seção 4 |
| `idsSistemaOrigem` | lista | Não | se enviado, a guia leva só as receitas desses sistemas (eSocial 1, Sero 5, Reinf CP 6, Reinf RET 7, MIT 8; `D + dctfweb/dados_de_dominio/`) |

Exemplo oficial mensal: `{"categoria":"GERAL_MENSAL","anoPA":"2027","mesPA":"11"}` (ou `categoria` 40, com
`idsSistemaOrigem:[1,8]`).

FATO: **saída** = `status`, `mensagens[]` (`codigo`, `texto`) e `dados` (texto JSON) com **apenas**
`PDFByteArrayBase64` (o "Documento DARF"). Sucesso: `Sucesso-DCTFWEB-MG00` "Requisição efetuada com sucesso" e
`Aviso-DCTFWEB-MG11` "Emissor Guia Pagamento executado com sucesso."
FATO: a página não documenta campos estruturados de valor principal, multa, juros, vencimento, código de barras ou
Pix. INFERÊNCIA: tudo isso só existe dentro do PDF; para ter número estruturado seria preciso ler o PDF (texto) ou
aceitar guardar só o PDF, como o sistema faz com guias de outros serviços. Se o PDF tem texto extraível:
NÃO CONFIRMADO (exemplo base64 não decodificado).

`GERARGUIAANDAMENTO313` (FATO, `D + dctfweb/servicos/gerar_guia_andamento/`): entrada igual, **sem**
`numeroReciboEntrega` e **sem** `DataAcolhimentoProposta`; a página diz que, para o MIT, a categoria é 40. Saída
igual (PDF). Serve para guia da declaração ainda não transmitida; **não é** o caminho do fluxo "RH marcou DCTFWeb
concluída" (que pressupõe transmitida), salvo para pré-visualizar.

## 4. Guia em atraso: reajustada, por qual data

- FATO: a página do `GERARGUIA31` **não traz seção de regras para guia atrasada**; a do 313 também não.
- FATO: `DataAcolhimentoProposta` é opcional, `aaaammdd`, "dia útil no município do contribuinte", **no mês
  corrente, igual ou posterior a hoje**, e segue as regras de "editar DARF" da DCTFWeb. O exemplo oficial é de
  reclamatória trabalhista com `mesPA` 12 e `DataAcolhimentoProposta` 20230731, descrito como guia paga em atraso em
  julho de 2023 (a página não explica a combinação).
- FATO (mensagens, `D + dctfweb/mensagens/`): `GUIA00` "Guia não emitida hoje; Selic do próximo mês ainda não
  divulgada"; `GUIA06` "A chamada deve conter proposta de data de acolhimento" e `GUIA07` "O serviço não aceita
  proposta de data de acolhimento; use o serviço que aceita"; `APIGUIA02`/`GUIA05` data proposta inválida;
  `GUIA13` valor da guia acima do limite da rede bancária (X).
- INFERÊNCIA: a Selic na mensagem GUIA00 indica que o serviço **acrescenta juros Selic** em guia vencida, e a data
  de acolhimento é a data para a qual o valor é atualizado (como a "data de consolidação" do SICALC). Sem
  `DataAcolhimentoProposta`, o provável é calcular para o dia da chamada. É leitura nossa, não está escrita.
- INFERÊNCIA: `GUIA06` ("a chamada precisa conter data") sugere que **há casos em que a data é obrigatória**
  (provavelmente guia em atraso ou categoria específica), sem a página dizer quais. NÃO CONFIRMADO.
- NÃO CONFIRMADO: se a guia atrasada sai reajustada (multa de mora + juros) ou com o valor original; qual data
  vale por padrão; se `DataAcolhimentoProposta` em mês anterior ao corrente é recusada (a regra "no mês corrente"
  sugere que sim: uma data de outro mês não passaria); como pagar guia de competência antiga que cruzou mais de um
  mês de atraso; se a multa de mora e os juros aparecem separados no PDF.
- FATO: guia do DARF da MAED (multa por atraso na entrega) só sai até o vencimento da multa (`GUIA14`), e o serviço
  dedicado (`GERARGUIAMAED36`) está "em prospecção". Notificação e DARF da MAED ficam no e-CAC (`TRANS14`).

## 5. Recusas e mensagens relevantes

FATO (`D + dctfweb/mensagens/`; a página **não informa HTTP** por código nem o tipo de cada um):

| Situação | Código(s) |
|---|---|
| declaração não transmitida / não ativa | `GUIA01`, `APIGUIA01` ("não é permitido emitir guia para declarações não ativas"), `TRANS12` ("A declaração não foi transmitida") |
| declaração não encontrada | `MG08`; `RELAT00` (sem declaração ativa para o relatório) |
| declaração mais recente em andamento | `MG10` (informar `numeroReciboEntrega`) |
| sem débito | `GUIA03` (sem débitos com saldo a pagar), `GUIA16` (declarações sem débitos com saldo a pagar), `GUIA02` (saldo abaixo de R$ X, guia não emitida) |
| débitos impedidos | `GUIA08`, `GUIA09`, `GUIA15`, `GUIA20` (consultar situação fiscal no e-CAC; `GUIA09`/`GUIA20` emitem guia só com Consignado e FGTS), `GUIA19` (guia parcial) |
| consignado vencido | `GUIA18` |
| validação de situação fiscal indisponível | `GUIA10` (a guia ainda é gerada), `GUIA11`, `GUIA12` |
| valor acima do limite bancário | `GUIA13` |
| data de acolhimento | `APIGUIA02`, `GUIA05`, `GUIA06`, `GUIA07` |
| origem inválida | `APIGUIA03` (idSistemaOrigem inválido) |
| gerais | `MG07` (dados inválidos), `MG19` (erro interno, tentar depois), `MG20` (campo `dados` ausente) |

- NÃO CONFIRMADO: **guia já paga**. Nenhuma mensagem lida trata disso; a documentação lida não diz se uma
  declaração cujo DARF já foi pago devolve `GUIA03`/`GUIA16` ou emite outra guia. Prova no trial.
- NÃO CONFIRMADO: texto exato e HTTP de cada recusa; valores dos "X" (por exemplo o piso do saldo, `GUIA02`).
- FATO (`D + dctfweb/changelog/`): 1.2.0 (10/10/2024) incluiu verificação de débitos com impedimento e tratamento do
  grupo Consignados na emissão da guia; 1.3.0 (01/09/2025) incluiu o filtro por sistema de origem.
- FATO (`D + dctfweb/erros_comuns/`): a página só trata erros de assinatura do XML na transmissão.

## 6. Como listar as competências em aberto (poucas chamadas)

- FATO (`D + dctfweb/`): a solução DCTFWeb **não tem serviço de listar declarações ou competências**. Todos os
  serviços exigem `categoria` + `anoPA` + `mesPA`: uma competência por chamada. Sem paginação a descrever.
- FATO (catálogo): os serviços de relatório de crédito e de débito (`CONSRELCREDITO34`, `CONSRELDEBITO35`), que
  poderiam ajudar, estão "em prospecção".
- FATO: `CONSRECIBO32` e `CONSDECCOMPLETA33` devolvem **só PDF** (nenhum campo de situação, saldo, vencimento ou
  pagamento). Não servem para montar lista estruturada.
- FATO (`D + mit/servicos/consultar_apuracao_ano_mes/`): `LISTAAPURACOES317` (idSistema `MIT`) lista as apurações
  MIT de um ano (ou de um mês): `anoApuracao` (obrig.), `mesApuracao`, `situacaoApuracao`; saída `Apuracoes[]` com
  `periodoApuracao` (AAAAMM), `idApuracao`, `situacao`, `dataEncerramento`, `eventoEspecial`, `valorTotalApurado`.
  Não traz guia, saldo a pagar nem situação de pagamento; os códigos de `situacao` não são descritos. É do MIT
  (apuração de tributos que alimentam a DCTFWeb), não da DCTFWeb; só lista o que foi encerrado no MIT.
- INFERÊNCIA: a lista de meses em aberto **não sai da API**. O sistema precisa dos próprios dados: o RH marca
  "DCTFWeb concluída" por competência no acompanhamento mensal, então o conjunto de competências a buscar é o
  conjunto de meses marcados concluídos e sem guia anexada. A guia de cada um sai por **1 chamada `GERARGUIA31`**
  (uma por competência). Com `GUIA03`/`GUIA16` sinalizando "sem débito" e, se confirmado, uma mensagem para guia
  paga, a própria chamada serve de sonda (cada sonda é uma emissão).
- INFERÊNCIA: o mês marcado em atraso de mais de um mês exige uma chamada por competência, cada uma com a data de
  acolhimento a decidir (seção 4).

## 7. Procuração

- FATO (`https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/servicos_vs_procuracoes/`):
  `GERARGUIA31` (linha 3.1), `CONSRECIBO32`, `CONSDECCOMPLETA33`, `CONSXMLDECLARACAO38` e `TRANSDECLARACAO310`
  exigem a procuração eCAC **00103** ("Acessar o sistema DCTFWeb"), quando o autor do pedido não é o próprio
  contribuinte. A página cita ainda que o evento E0301 (DCTFWeb) exige a mesma procuração 00103 para acompanhar
  contribuintes monitorados.
- FATO: `GERARGUIAANDAMENTO313` e os serviços do MIT (314 a 317) **não constam** na tabela. Procuração desses:
  NÃO CONFIRMADO. INFERÊNCIA: provável 00103 também, sem prova.
- INFERÊNCIA: diferente do SICALC (`n/a`), aqui o escritório precisa da procuração 00103 de cada Cliente. Isso vira
  pendência de onboarding do Cliente (ver `serpro-api.md` para o fluxo geral da procuração).
- NÃO CONFIRMADO: a mensagem/HTTP de ausência de procuração para esses serviços (a lista de mensagens lida não tem
  código de procuração; a FAQ lida em `serpro-listar-meses-em-atraso.md` diz que 403 é cobrado).

## 8. Custo e limites

- NÃO CONFIRMADO: preço por chamada e faixa. A Loja Serpro devolveu 403 ao acesso automatizado nas pesquisas
  anteriores, e o catálogo não traz categoria de cobrança (só diz que a coluna Tipo é "o método invocado").
- FATO (catálogo): `GERARGUIA31` e `GERARGUIAANDAMENTO313` são do tipo **Emitir**; os demais são Consultar. Por
  `serpro-listar-meses-em-atraso.md` (códigos de retorno e FAQ, a reler no trial): 400, 401, 404, 429 e 5xx não
  são bilhetados; 200, 202 e 403 são. INFERÊNCIA: cada guia gerada com sucesso é uma chamada de categoria Emissão;
  recusas por regra de negócio podem voltar 200 (`MG04`: "sucesso técnico, mas parâmetros implicam erro de
  negócio") e então seriam cobradas. A página de mensagens não diz o HTTP de cada recusa.
- NÃO CONFIRMADO: limite de requisições, tamanho da resposta e prazo; teto síncrono de 30 s do gateway já está em
  `serpro-listar-meses-em-atraso.md` (a emissão com PDF deve caber nele).

## 9. O que sobra para provar no trial

1. Guia atrasada sai reajustada (multa + juros)? Com qual data (hoje? `DataAcolhimentoProposta`)? Em qual
   mês/competência ela é recusada? O PDF mostra multa e juros separados e vencimento?
2. Quando `DataAcolhimentoProposta` é obrigatória (`GUIA06`) e quando é proibida (`GUIA07`; provável 313).
3. Competência com DARF já pago: o que devolve (`GUIA03`? `GUIA16`? outra mensagem?), e se é cobrada.
4. HTTP e texto de cada recusa (declaração não transmitida, sem débito, débito impedido) e qual é cobrada.
5. Procuração 00103 realmente exigida (e se `autorPedidoDados` = escritório basta), e a do 313 e do MIT.
6. PDF com texto extraível (para ler valor e vencimento), tamanho, tempo de resposta.
7. Preço da categoria Emissão e limite de taxa.
8. Significado de `situacao` do `LISTAAPURACOES317` e se vale para algum fluxo (só MIT).
9. Se a declaração sem movimento, retificada ou com mais de um recibo da mesma competência muda o resultado
   (`MG10`, `numeroReciboEntrega`).
