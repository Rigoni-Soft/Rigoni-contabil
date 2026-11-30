# Pesquisa: fonte da tabela CNAE, anexo e elegibilidade ao Fator R (ticket #361)

Data de consulta: 27/11/2026. Resolução local, sem commit.
Limitação: as leituras foram feitas por ferramenta de busca/fetch que resume páginas longas; trechos longos (Res. CGSN 140 consolidada, Res. CGSN 190) foram lidos só em parte. Onde não deu para confirmar, está escrito.

## Fatos (base legal)

- LC 123/2006, art. 18 (Planalto: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm). A regra do Fator R vem das alterações da LC 155/2016:
  - §5º-I: serviços tributados pelo Anexo V (redação da LC 155/2016; itens como medicina veterinária, comissaria, despachantes, tradução e interpretação).
  - §5º-J: se a razão folha/receita bruta for igual ou superior a 28%, as atividades do §5º-I passam ao Anexo III.
  - §5º-K: a razão usa os 12 meses anteriores ao período de apuração.
  - §5º-M: se inferior a 28%, as atividades do §5º-B (itens XVI e XVIII a XXI: fisioterapia, arquitetura, medicina, odontologia, psicologia etc.) e do §5º-D (ex.: laboratórios, prótese, licenciamento de software) ficam no Anexo V.
- Resolução CGSN 140/2018 (texto consolidado em espelho: https://www.contadores.cnt.br/legislacoes/resolucao-cgsn%20no%20140-%20de%2022-de-maio-de-2018.html; publicada no DOU em 24/05/2018):
  - art. 25, §1º, V: serviços do Anexo III ou V conforme o fator "r" (>= 0,28).
  - art. 26: fator "r" = folha de salários dos 12 meses anteriores / receita bruta total dos 12 meses anteriores; §6º: nos primeiros meses de atividade o fator é fixado em 0,28.
  - A lista de atividades na Res. 140 e na LC é por descrição textual, com remissão aos parágrafos da LC. Os Anexos VI e VII da Res. 140 listam CNAE, mas só de atividades impeditivas e de códigos ambíguos (art. 8º, §§1º e 2º), não do Fator R.
- Mudanças recentes em 2026 (Resoluções CGSN que alteram a 140):
  - 187/2026 (17/04): prazos de parcelamento. Sem relação.
  - 190/2026 (4/8, DOU 10/08/2026): grande reforma ligada a IBS/CBS; altera arts. 25 e 26 (inclusive parágrafos sobre fator "r"), reescreve os Anexos I a V (art. 6º) e produz efeitos a partir de 01/01/2027 (art. 9º). NÃO confirmei se a lista de atividades sujeitas ao Fator R ou o limite de 28% mudou; a leitura do artigo 25, §1º, V ficou incompleta. Fonte lida: https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm
  - 191/2026 (4/8, DOU 11/08/2026): só arts. 59 e 79 (NFS-e nacional); não toca arts. 25/26/anexos (confirmado). https://www.contadores.cnt.br/legislacoes/resolucao-cgsn-no-191-de-04-08-2026.html
  - 195/2026 (22/10/2026): só arts. 91 e 106-C (MEI/DASN-Simei); não toca fator r (confirmado). Efeitos em 01/01/2027. https://netcpa.com.br/colunas/resolucao-cgsn-no-1952026-altera-a-resolucao-cgsn-no-14018-que-dispoe-sobre-o-regime-especial-unificado-de-arrecadacao-de-tributos-e-contribuicoes-sn/28572
- Última alteração da lista de atividades sujeitas ao Fator R: pela LC 155/2016 (efeitos desde 2018). Não achei alteração posterior da lista no que li, salvo a incerteza acima sobre a Res. 190/2026 (vigência 01/2027). Data exata "da última alteração" por dispositivo exige o consolidado oficial do CGSN, que não consegui abrir (o portal https://www8.receita.fazenda.gov.br/simplesnacional/ devolveu só a página-índice).

## Fatos (formato publicado pelo governo)

- Não encontrei tabela oficial CNAE -> anexo -> Fator R em formato reutilizável (CSV/JSON/API, dados.gov.br) nem licença associada. O que o governo publica é texto normativo (HTML/PDF) por descrição de atividade. A Receita publica um PDF-resumo da evolução dos anexos (https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Anexos_LC%20123_Evolucao_Historica.pdf, 2018, 6 páginas, não legível por mim) que se declara apenas resumo.
- O mapeamento CNAE -> atividade -> anexo é feito pelo PGDAS-D / sistemas do Simples; não achei esse arquivo público. Afirmação de que "não há tabela oficial por CNAE" vem de site de terceiros (buscadorncm.com.br) e não foi confirmada em fonte primária.

## Fatos (fontes secundárias)

- Contabilizei, tabela CNAE (https://www.contabilizei.com.br/contabilidade-online/cnae/): atualizada em 27/08/2026, colunas CNAE, descrição, anexo, Fator R (Sim/Não), alíquota inicial. Não declara fonte da tabela. Amostra lida: 8630504 odontologia = III, Sim; 7111100 arquitetura = III, Sim; 7490104 intermediação = V, Sim; 6911701 advocacia = IV, Não; 4399101 = III, Não; 6201501 aparece em duas linhas (V e III, Sim) sem explicação.
- Agilize (https://agilize.com.br/artigos/ferramenta-cnae-permite-fator-r): ferramenta de consulta por CNAE; publicada 17/10/2026, atualizada 06/11/2026; regra simplificada "resultado Anexo III ou V = sujeita ao Fator R"; não lista CNAEs nem linka os textos legais.
- Contajá (https://contaja.com.br/lp/tabela-cnae-simples-nacional/): tabela de 1.335 atividades baseada na LC 123 e Res. 140; diz que não substitui consulta oficial.
- Contabilidade.com, Jornal Contábil (tabela de jan/2018, desatualizada) e Contábeis foram vistos só na busca.
- O serviço de contabilidade citado pelo autor do ticket não foi identificado; tratei Contabilizei, Agilize e Contajá como candidatos. A comparação com o site citado fica pendente de o autor informar o site.

## Interpretação (não é fato)

- Não há fonte oficial por CNAE: a elegibilidade é por atividade descrita em lei, e a tabela por CNAE é uma tradução feita por contadores. Um mesmo CNAE pode cair em Anexos diferentes conforme a atividade efetivamente exercida (ex.: software sob encomenda vs. licenciamento), o que as tabelas comerciais mostram como duas linhas.
- Por isso a tabela externa deve ser tratada como sugestão; a conferência final é do contador (a própria Agilize diz isso).
- A Res. CGSN 190/2026 mexe nos anexos a partir de 01/01/2027; a tabela precisa de data de vigência.

## Efeito de "não se encaixar" (só fato)

- CNAE/atividade não sujeita ao Fator R: o anexo é fixo (I, II, IV, ou III sem fator r), sem depender da razão folha/receita.
- Atividade sujeita ao Fator R: razão >= 28% = Anexo III (alíquota inicial 6%); < 28% = Anexo V (alíquota inicial 15,5%), conforme Agilize/LC 123 art. 18 §§5º-J e 5º-M (valores de alíquota inicial vêm de fonte secundária, dos anexos vigentes em 2026).

## Recomendação (interpretação)

1. Fonte de referência: texto da LC 123/2006 art. 18 e Res. CGSN 140 art. 25/26 (Planalto, CGSN/Receita) para a regra; conferir a Res. 190/2026 antes de 01/01/2027. Para o mapeamento por CNAE, usar tabela de contador como insumo, cruzada com a lista oficial por descrição.
2. Guardar a tabela versionada no sistema (CNAE, anexo, elegibilidade, vigência inicial/final, fonte, data de conferência), em vez de consultar site externo em tempo de uso: não há API oficial, os sites são páginas HTML sem contrato de estabilidade, e a regra muda por vigência (01/2027).
3. Pendente: obter o consolidado oficial do CGSN e identificar o site citado no ticket.

## Atualização (27/11/2026, rodada 2): conferência da base da ficha e Res. CGSN 190/2026

Base conferida: a ficha de referência do autor (`FORMULARIO ABERTURA DE FIRMAS.html`, na pasta Downloads) embute 1.332 CNAEs únicos (campos: código, descrição, anexo, `fr` = Fator R, `v` = vedada). Conferência feita por subagentes de pesquisa; as partes marcadas "julgamento" são do subagente, por descrição, e não por fonte oficial.

### FATO: código e descrição
- A API de subclasses do IBGE (https://servicodados.ibge.gov.br/api/v2/cnae/subclasses) devolve 1.332 subclasses; a API não informa a versão (que seja a CNAE 2.3 é interpretação, pelo número). Cobertura: 1.332 de 1.332, nenhum código a mais nem a menos.
- Descrição igual depois de normalizar acento e caixa: 1.307; 25 diferem na redação (3 só em abreviação); **2 descrições erradas para o código** (0,15%): 6435-2/02 e 8599-6/03.

### FATO: vedações (campo `v`) contra os Anexos VI e VII da Res. CGSN 140/2018
- Fonte secundária (Legisweb, consolidado com a Res. 143/2018; PDF do Anexo VI e lista do Anexo VII): o Anexo VI tem 101 códigos e o VII, 22. A base concorda com 108 dos 123 e diverge em 15 (12,2%).
- **13 CNAEs do Anexo VI (que impedem a opção) estão na base como permitidos**, com anexo: 4922-1/02, 6911-7/02, 6912-5/00, 8299-7/04, 8550-3/01, 9411-1/00, 9412-0/01, 9412-0/99, 9430-8/00, 9491-0/00, 9492-8/00, 9493-6/00, 9499-5/00. É o erro mais grave: um cartório ou entidade religiosa apareceria como optante possível.
- 2 CNAEs do Anexo VII (ambíguos, permitidos se a empresa declarar só atividade permitida) estão como vedados: 6619-3/02 e 6619-3/99.
- 25 códigos marcados `v` não constam nos anexos (a LC 123 art. 17 veda por atividade, não por CNAE; combustíveis, planos de saúde, jogos, entre outros). Não foram confirmados um a um e não contam como erro.

### JULGAMENTO (do subagente): Fator R
- Das 105 entradas `fr`, 52 correspondem a alguma atividade listada na norma; **53 parecem não corresponder** (sobretudo manutenção, reparação e instalação do grupo 33xx, usinagem, solda, gráfica e serviços agrícolas; a norma, art. 25 §1º III g, manda "instalação, reparos e manutenção em geral" ao Anexo III direto). **23 CNAEs com atividade listada na norma não têm `fr`** (saúde, veterinária, publicidade, despachantes e outros). Inconsistência interna: 8610-1/01 tem `fr` e 8610-1/02 não. Dúvidas menores em 6399-2/00, 6319-4/00, 7420-0/02 a 05 e 7490-1/02. A norma lista por descrição (alíneas a a x, com residual), então o enquadramento tem margem; 76 de 128 itens avaliados são divergência possível (59%), número que depende desse julgamento.

### FATO: Res. CGSN 190/2026 (consulta parcial)
- Efeitos em 01/01/2027; altera os arts. 25 e 26 e reescreve os Anexos I a V (art. 6º). Os títulos dos Anexos III e V seguem com o limite de 28% ("fator r" igual ou superior ou inferior a 28%) e remetem ao "inciso V do § 1º do art. 25". A regra dos 2 primeiros meses com fator 0,28 continua (art. 26 §6º). O art. 26 passa a usar os 12 meses antecedentes ao mês anterior ao período de apuração (confirmado no texto de espelho; a comparação com a Res. 140 vem de blog).
- LC 238/2026 (21/10/2026) altera o art. 18-A da LC 123 (MEI); não mexe no Fator R, segundo blog (texto não lido).
- **Sem confirmação:** o conteúdo do art. 25 §1º V (lista de atividades do Fator R) e o art. 26 §7º e §§8º a 10 não foram lidos; a fonte primária (Receita, SIJUT2 `idAto=152832`) só devolveu o cabeçalho e o PDF do DOU veio ilegível. Fontes lidas: https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm e https://www.legisweb.com.br/legislacao/?id=499102 (ambas truncadas).

### Conclusão
- A base serve como **fonte inicial de código, descrição e busca** (cobertura total, 0,15% de descrição errada).
- Anexo e vedação: usar como **sugestão**, com os 13 CNAEs do Anexo VI e os 22 do Anexo VII a revisar.
- **Fator R: o campo menos confiável**; tratar como sugestão e deixar a decisão ao contador.
- Tabela versionada no sistema (CNAE, anexo, elegibilidade, vedação, vigência inicial e final, fonte, data de conferência), com a vigência de 01/01/2027 prevista.
- Antes de 01/01/2027 ainda é preciso ler o art. 25 §1º V da Res. 190 numa fonte primária.
