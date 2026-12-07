# ADR 0028 — Guias em atraso: janela de 12 meses, sem data de consolidação e DARF pela DCTFWeb

**Status:** aceita (2026-11-30), datas revistas em 2026-12-07 — mapa #374, spec #384

## Contexto

O cliente só conseguia a guia do mês corrente (DAS e parcelamento). O autor quer um serviço à parte que entregue a guia
em atraso já com multa e juros, na URA e em Serviços do cliente, e que o DARF entre como o DAS. As pesquisas na
documentação oficial do Integra Contador mostraram: o DAS do Simples e o do MEI aceitam uma data de consolidação e
devolvem o valor atualizado; o parcelamento só aceita a parcela (AAAAMM) e devolve o PDF; o SICALC exige o valor do
imposto de entrada (alguém teria de digitá-lo); a DCTFWeb gera o DARF da declaração já transmitida, sem valor de
entrada, mas só em PDF e sem listar competências.

## Decisão

- **Janela de 12 meses de vencimento** terminando no mês anterior ao atual, em vez de "mesmo ano fiscal": o
  ano-calendário deixava janeiro vazio e fevereiro quase vazio.
- **O sistema não determina datas.** Nenhuma data de consolidação é enviada ao provedor: a guia sai com o valor e o
  vencimento que a Receita põe no documento, para o dia do pedido. A validade é esse dia, então o PDF guardado só é
  reenviado no mesmo dia. A lista de meses usa só o mês: DAS e DARF vencem no mês seguinte à competência, a parcela no
  próprio mês. (Substitui "consolidação no próximo dia útil".)
- **O DARF vem da DCTFWeb, não do SICALC.** O RH só marca o Serviço do acompanhamento DCTFWeb como concluído; o
  sistema busca a guia e a entrega no mesmo job e na mesma regra do DAS, pelos Destinos do Setor RH. Ninguém digita
  receita nem valor.
- **A lista de meses do DARF vem do acompanhamento do RH** (a API não lista competências); a do Simples vem de uma
  consulta por ano e a do MEI de até 12 tentativas, ambas guardadas por Cliente e ano para não encarecer o serviço.
- **O parcelamento atrasado e o DARF atrasado entram sem chave de desligamento.** O cliente do escritório informa que a
  guia vencida já vem reajustada; a documentação do Serpro não confirma. A validação é a homologação.
- **A regra de atraso e o catálogo de serviços do cliente viram módulos próprios** (limpeza prévia), para o serviço
  novo não repetir a lista de guias em seis lugares nem deixar a regra de datas dentro do gateway.

## Alternativa descartada

SICALC para o DARF: obrigaria o RH ou o Funcionário a digitar receita e valor todo mês, e um valor errado iria direto
ao cliente. Ano-calendário como janela: perde o vencimento de dezembro em janeiro.

## Consequências

- O sistema não sabe se o DARF ou a guia já foi paga e pode entregar uma guia já quitada; a mensagem não mostra valor.
- Se a homologação mostrar que parcela ou DARF vencido não vem reajustado, a decisão precisa ser reaberta.
- A procuração do cliente precisa cobrir o PGDAS-D e a DCTFWeb; é trabalho do escritório, fora do código.
