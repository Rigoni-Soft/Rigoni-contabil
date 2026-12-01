# ADR 0022 — Alteração, baixa e reativação pela ficha; Cliente inativo é estado derivado da data de fim

**Status:** aceita (2026-11-27) — mapa #360, ticket "Alteração, baixa e reativação de empresa já cadastrada". Emenda o ADR 0016 (edição direta do ADM nos campos da ficha).

## Contexto

O ADR 0020 criou a ficha de quatro tipos e deu ao Societário a criação do Cliente e a troca do Regime. Faltava dizer como a alteração e a baixa agem num Cliente existente, o que "inativo" significa para o resto do sistema (hoje `clientes` não tem marcador de estado e URA, atendimento, jobs, busca e contagens leem todo Cliente) e se há reativação.

## Decisão

- **Alteração e baixa seguem o ciclo da abertura** (preenche, ADM completa, Admin confirma, Societário conclui), partem de um Cliente existente e pré-preenchidas. **Só a conclusão muda o Cliente**, e o Societário aplica a mudança inteira. A revisão mostra só os campos alterados, valor atual e proposto; na conclusão o "antes" é reconferido e o Societário é avisado se o Cliente mudou desde a abertura.
- **Os dados da ficha só mudam por ficha** (empresa, endereço, atividades, sócios, valores, Regime, CNPJ): a edição direta do ADM em `clientes` (ADR 0016) deixa de existir para eles. Responsável, cadastro operacional, contatos, parcelamentos e documentos avulsos seguem sendo editados direto.
- **Baixa:** guarda a **data de fim da responsabilidade** (de toda baixa) e um motivo obrigatório, mais, opcionais (a empresa pode simplesmente encerrar), o **escritório que assume** (texto livre) e o contato dele (nome e telefone), que o aviso mostra. O Cliente é **inativo** quando a data de fim já passou: estado derivado da data, sem flag e sem job. Data futura mantém o Cliente ativo até lá. Inativo some da lista, da busca (filtro "inativos", com selo), das contagens e dashboards, dos jobs de envio (sem contar atraso) e da fila do Responsável (guardado como histórico); a URA trata o contato como não cadastrado; nada é apagado e os documentos já entregues continuam legíveis a quem já os lia.
- **Reativação não é tipo de ficha:** é uma ficha de alteração que limpa a data de fim (serve também para cancelar uma baixa futura). Tudo o que estava guardado volta; o Responsável não volta e o ADM atribui de novo (como o ADR 0015).
- **Trocar o Regime** sempre passa por ficha de alteração, no ciclo padrão; o Societário a abre e a aplica quando emitir a alteração contratual de mudança de Regime (a alteração contratual entra como documento obrigatório; motivo "alteração contratual"). A conclusão não apaga dados (ADR 0016), cria ou esconde o cadastro operacional do SN e gera as providências do catálogo do novo Regime (prazo de 30 dias).
- **Avisos:** na conclusão, todos os Setores recebem "Cliente baixado" (com a data de fim) ou "Regime alterado" (anterior e novo), pela regra da spec #359; não há aviso no dia em que a data de fim chega.
- **Mudança de cadastro:** a conclusão grava um evento por campo alterado, na mesma transação, com a referência da ficha. O aviso ao Líder do Societário do ADR 0016 não dispara na conclusão de ficha, só em mudança feita fora dela.

## Alternativa descartada

Flag `ativo` virado por job na data de fim: dessincroniza (o job falha ou atrasa) e exige um job a mais; a data derivada vale na hora, em qualquer consulta.

## Consequências

- `clientes` ganha a data de fim; toda leitura que lista ou conta Clientes passa a filtrar o estado pela mesma regra, num só lugar.
- A URA e os jobs precisam do predicado "Cliente inativo"; a pergunta de "falar com atendente" para contato de Cliente baixado fica para o ticket da URA.
- A data de início da responsabilidade (transferência recebida) é decidida no ticket da transferência.
