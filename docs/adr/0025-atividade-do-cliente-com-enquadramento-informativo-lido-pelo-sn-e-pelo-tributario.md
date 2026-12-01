# ADR 0025 — Atividade do Cliente com enquadramento informativo, lido pelo SN e pelo Tributário

**Status:** aceita (2026-11-27) — mapa #360, ticket "Fator R e atividade principal na ficha". Pesquisa de base: `docs/pesquisa/fator-r-cnae.md`.

## Contexto

A ficha precisa registrar a atividade da empresa e dizer se ela se encaixa no Fator R e em quais anexos. A pesquisa mostrou que não há tabela oficial por CNAE: a base da ficha de referência do autor tem código e descrição confiáveis (2 descrições erradas em 1.332), mas anexo, vedação e sobretudo Fator R valem só como sugestão, para o contador revisar. O autor não quer que o sistema aplique a regra da lei: só quer a informação.

## Decisão

- **Só informação.** O sistema não calcula razão folha/receita, não avisa vedação, não bloqueia nem pede correção com motivo. A busca de atividade (descrição ou CNAE) mostra, por resultado, o regime em que pode se enquadrar (se pode ser Simples Nacional), os anexos elegíveis e se é elegível ao Fator R.
- **O Cliente persiste** o Regime, o CNAE (uma **principal**, obrigatória para o Admin confirmar, e várias **secundárias**), os **anexos elegíveis** e a **elegibilidade ao Fator R** de cada atividade, copiados da tabela na hora da escolha, para que os Setores cabíveis usem a informação. Trocar a principal numa alteração passa pela ficha e gera o evento de Mudança de cadastro. Na transferência, a BrasilAPI traz principal e secundárias como sugestão editável.
- **Leitura:** os Setores **Simples Nacional** e **Tributário** leem esses dados (Líder e Funcionário), além de quem já lê o Cliente (Admin, ADM, Societário); é uma exceção ao "os campos que cada Setor enxerga não mudam" do ADR 0020, só para atividade, anexos e Fator R, e entra na tabela única de casos do ADR 0016.
- **Tabela de referência no banco**, com CNAE, descrição, regime possível, anexos, elegível ao Fator R, fonte e data de conferência, mantida pelo **Líder do Societário**; sem vigências nem histórico (edita-se a linha quando a lei mudar). Carga inicial: a base da ficha do autor, com as 2 descrições corrigidas pelo IBGE e os 13 CNAEs do Anexo VI como vedados. Conferir a tabela com o contador antes de 01/01/2027 (Res. CGSN 190/2026) é pendência de entrega.
- **Busca:** usa a Busca compartilhada (ADR 0017), com a fonte "atividade" (várias palavras, sem acento nem caixa, por descrição, código e palavras-chave). O prospect vê só código e descrição, nunca regime, anexo nem Fator R. Com Regime Presumido ou Lucro Real a busca continua informando, sem mudar nada.
- **"O que muda no fluxo quando não se encaixa"**: a levar ao cliente.

## Alternativa descartada

Calcular o Fator R (folha e receita de 12 meses), avisar vedação e permitir correção com motivo, e guardar a tabela por vigência: aplicaria uma regra que o autor não quer usar, sobre uma tabela cujo Fator R é o campo menos confiável da pesquisa.

## Consequências

- O Cliente guarda uma cópia do enquadramento da época da escolha; se a tabela mudar depois, o Cliente não muda sozinho (muda por ficha de alteração).
- A leitura do SN e do Tributário entra na política de acesso e na tabela de casos de teste (papel, Setor, ação).
- Como os Setores são dado (ADR 0014), "SN" e "Tributário" são os Setores atuais pelo nome; a regra aponta para Setor, não para um enum.
