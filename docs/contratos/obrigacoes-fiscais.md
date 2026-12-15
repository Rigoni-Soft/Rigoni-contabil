# Contrato: obrigações fiscais do Cliente

Contrato **neutro** que o sistema espera de qualquer fonte de DAS, guia de parcelamento e CND. Nenhum
termo de provedor aparece aqui: o Serpro (ver `docs/pesquisa/serpro-api.md`) é só um dos adapters
possíveis (#66), traduzido pra este formato. Em desenvolvimento quem responde é `mock-api/` (`yarn mock:api`).

Configuração: `OBRIGACOES_FISCAIS_URL` (padrão `http://127.0.0.1:4010`). Porta no código:
`ObrigacoesFiscaisPort`; adapter: `ObrigacoesFiscaisHttpGateway`. A CND tem porta própria: `CertidaoCndPort` / `CertidaoCndHttpGateway`.

`{cnpj}` = 14 caracteres `[0-9A-Z]` (CNPJ numérico ou alfanumérico), sem máscara. Datas `AAAA-MM-DD`; valores em centavos; PDFs em base64.

| Recurso | Resposta 200 |
|---|---|
| `GET /clientes/{cnpj}/autorizacao` | `{ "vigente": true, "dataExpiracao": "2027-12-31" }` ou `{ "vigente": false }` |
| `GET /clientes/{cnpj}/das` | `{ nomeArquivo, pdfBase64, competencia "AAAA-MM", valorCentavos, multaCentavos?, jurosCentavos?, vencimento }` |
| `GET /clientes/{cnpj}/parcelamentos?ignorar=AAAAMM,...` | `{ "guias": [{ nomeArquivo, pdfBase64, parcela "AAAAMM", valorCentavos?, vencimento? }] }`: 0, 1 ou várias, uma por parcela (ver abaixo) |
| `GET /clientes/{cnpj}/cnd` | `{ nomeArquivo, pdfBase64, validade }` |

Salvo o `422 { "recusa" }` com código conhecido (ver Recusas esperadas), qualquer resposta não-2xx, timeout (10 s) ou
corpo fora deste formato vira `ServicoExternoError` no sistema — falha esperada, nunca derruba o restante.

## DAS de um período

Sem parâmetros, `GET /clientes/{cnpj}/das` é o DAS que vence no mês corrente (período de apuração do mês anterior). Com
`?regime=simples_nacional|mei&periodo=AAAA-MM` é o DAS daquele período de apuração, com o valor atualizado para o dia
do pedido: o sistema não envia data de pagamento (`docs/adr/0028`). `multaCentavos` e `jurosCentavos` vêm quando o
provedor os devolve.

## Recusas esperadas

O provedor pode não emitir por um motivo do próprio Cliente ou período. A resposta é `422 { "recusa": código }` e vira
`RecusaFiscalError` (falha por Cliente, não indisponibilidade). Códigos: `ja_pago`, `sem_debito`, `abaixo_do_minimo`,
`declaracao_nao_transmitida` e `limite_de_parcelas`. No log vai só o código.

## Guias de parcelamento do CNPJ (#123)

`GET /clientes/{cnpj}/parcelamentos` devolve **todas as guias que o provedor emite hoje para o CNPJ**, uma por parcela (atrasadas e a vencer): zero, uma ou várias. Substitui o antigo `GET /clientes/{cnpj}/parcelamento` (uma guia só), que não existe mais em nenhum lugar (porta, mock, adapters).

- **Só parcelamentos com `origem = receita_federal`.** `pgfn` nunca chega ao provedor fiscal (a guia dela é o PDF anexado pelo escritório): quem chama (job e URA) filtra por `origem` antes; porta e mock não conhecem a PGFN. O regime do Cliente escolhe o parcelamento do provedor (Simples Nacional ou MEI), só o ordinário.
- **O provedor não diz de qual parcelamento do Cliente é cada guia.** Quem chama **atribui depois de baixar**, cada guia ao parcelamento e ao CNPJ dela (por exemplo, pelo `valorCentavos` contra o `valor_parcela_centavos` guardado e pela parcela), e **roteia o parcelamento marcado como interno ao financeiro**, nunca ao Cliente. O `codigo` do parcelamento é rótulo nosso (`PARC-XXXXXXXX` quando o Recibo não traz código) e não vai ao provedor.
- **`?ignorar=`**: parcelas (AAAAMM, separadas por vírgula) já entregues. O provedor não as emite de novo, porque cada emissão é cobrada.
- **Sem guias não é erro**: `{ "guias": [] }` (sem parcelamento ativo, sem saldo devedor, nada emitível). Indisponibilidade (rede, timeout, 5xx, corpo fora do contrato) é `ServicoExternoError`, que o consumidor repete. Recusa fiscal (ver Recusas esperadas) é `RecusaFiscalError`, que o consumidor não repete. Sem autorização vigente, o adapter real devolve `ForbiddenError` (o contrato HTTP/mock não modela autorização aqui).
- `valorCentavos` é opcional no contrato, mas o adapter Serpro o preenche (vem da lista de parcelas).

## Adapter real (Serpro, #66)

`OBRIGACOES_FISCAIS_MODO=serpro` troca o mock pelo `ObrigacoesFiscaisSerproGateway` (Integra Contador). Trial no Preview e
produção com e-CNPJ no Production, por `SERPRO_AMBIENTE`: variáveis e guarda do certificado em `docs/deploy/serpro.md`. Traduções: DAS = PGDASD/GERARDAS12 do **mês anterior**; parcelamento = o parcelamento **ordinário** do regime do Cliente (PARCSN para Simples Nacional, PARCMEI para MEI; PERT e RELP estão fechados a novas adesões), uma guia por parcela emitível
(atrasadas e a vencer), só PDF e valor (sem vencimento): **1 consulta** (`PARCELASPARAGERAR162`/`202`, lista parcela e valor) e **1 emissão por parcela** (`GERARDAS161`/`201`, que só aceita `parcelaParaEmitir`), sem as de `?ignorar=` e **sem pré-consulta de autorização**. DAS de um período = `GERARDAS12` (Simples) ou PGMEI `GERARDASPDF21` (MEI), sem `dataConsolidacao`. A procuração é conferida num só lugar, depois da falha, no DAS de um período do Simples e no parcelamento (o PGMEI não a exige). Recusas: `MSG_23018` (já pago); `MSG_23019` e `MSG_ISN_070` (sem débito); `MSG_23017`, `MSG_A0009` e `MSG_ISN_066` (abaixo do mínimo); `MSG_23015`, `MSG_ISN_005` e `MSG_ISN_027` (declaração não transmitida); `ER_N015` (limite de parcelas). O corpo de um aviso sem DAS e a forma de `detalhamento` (objeto ou lista) ficam a confirmar na homologação; lista com mais de um item é `ServicoExternoError`, para não entregar valor e vencimento só do primeiro. Mensagens do parcelamento: `ER_E001`, `ER_N003` e `ER_N008` (nada a emitir) e 204/404 = lista vazia; `ER_N005`/`ER_N006` (a parcela não sai agora) = só aquela parcela fica de fora. Queda no meio devolve as guias já baixadas (as outras vêm na rodada seguinte); sem nenhuma, a recusa fiscal vira `RecusaFiscalError` sem consultar a autorização; nas demais falhas a autorização (Integra-Procurações) é consultada uma vez só para classificar: vencida = `ForbiddenError`, senão indisponibilidade. A consulta do MEI (`PARCELASPARAGERAR202`) e o formato real de `listaParcela` e de `mensagens[].codigo` ficam a confirmar no CNPJ real; autorização = Integra-Procurações (vigente se alguma procuração não venceu).
A **CND** é porta separada (`CertidaoCndPort`, `CND_MODO`, 3 variáveis `SERPRO_CND_*`): produto avulso "Consulta CND", token próprio sem certificado, consulta repetida com a `Chave` enquanto o status for 7. O endpoint de produção (`consulta-cnd/v1/certidao`) foi inferido do exemplo de trial: confirmar no Swagger com o contrato ativo.

## Procurador PF (AutenticaProcurador)

Com as cinco variáveis do procurador preenchidas (`SERPRO_PROCURADOR_CPF`, `SERPRO_PROCURADOR_NOME`, `SERPRO_CONTRATANTE_NOME`, `SERPRO_PROCURADOR_CERTIFICADO_P12_BASE64`, `SERPRO_PROCURADOR_CERTIFICADO_SENHA`), o autor do pedido deixa de ser o CNPJ do escritório e passa a ser o CPF do contador (procurações do e-CAC ao CPF): o adapter assina o Termo de Autorização (XMLDSig enveloped, RSA-SHA256) com o e-CPF, envia ao `AUTENTICAPROCURADOR/ENVIOXMLASSINADO81` (endpoint `Apoiar`) uma vez por token — válido até a meia-noite do dia seguinte, reenvio do mesmo termo responde 304 com o token no `etag` — e reutiliza o `autenticar_procurador_token` nas chamadas seguintes; a consulta de autorização passa a olhar `outorgado` = CPF do procurador. Sem as variáveis, o comportamento é o anterior (autor = escritório). No trial, o mesmo fluxo roda contra `integra-contador-trial`, sem `jwt_token`. O DAS MEI dispensa o fluxo (PGMEI é `n/a` na tabela oficial): sem token e sem autor procurador na chamada, e sem pré-consulta de autorização no `GuiasFiscaisGateway`. O CPF do procurador pode vir com ou sem máscara (normalizado para 11 dígitos antes de validar).

## Mock

`POST /__modo` com `{"modo": "normal" | "falha" | "sem_autorizacao" | "sem_parcelas"}` troca o cenário:
`falha` responde 503 em tudo; `sem_autorizacao` devolve `vigente: false`; no normal as guias de parcelamento são 2 (atrasada + do mês), `sem_parcelas` nenhuma.
