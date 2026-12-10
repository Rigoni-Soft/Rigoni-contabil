# ADR 0023 — Transferência recebida: data de início derivada, origem do Cliente e o mesmo ciclo de confirmação

**Status:** aceita (2026-11-27) — mapa #360, ticket "Transferência recebida de outro escritório". Complementa o ADR 0022 (a data de início é o par da data de fim).

## Contexto

O pedido previa que o ADM preenche tudo, anexa o documento de mudança de escritório, informa a data em que o escritório passa a ser responsável e o nome do escritório antigo, e que uma pessoa definida confirma antes de o processo seguir. Faltava dizer quem é essa pessoa, o efeito da data nos jobs e nos envios e como a transferência aparece no aviso de novo cliente.

## Decisão

- **A pessoa que confirma é o Admin** (ou o delegado dele, ADR 0020). A confirmação da ficha é essa confirmação; não há segundo botão.
- **Data de início da responsabilidade** (passada ou futura, sem teto) é par da data de fim: o Cliente é **ativo** quando a data de início já chegou e a de fim não existe ou ainda não chegou. Antes do início o Cliente existe e aparece na lista com o selo "inicia em dd/mm"; jobs de envio, contagens, a fila do Responsável e a URA o ignoram até a data (a URA o trata como não cadastrado). Com data retroativa, jobs cobram e contam só a partir do mês da data de início (sem lembrete nem atraso de competência anterior).
- **Origem do Cliente:** o Cliente guarda se nasceu de abertura ou de transferência, o escritório antigo (texto livre, obrigatório para enviar a ficha) e a data de início, visíveis a quem lê o Cliente.
- **Aviso de novo cliente** (spec #359), na conclusão, a todos os Setores, distingue os dois: "Novo cliente" ou "Novo cliente, transferido de outro escritório"; no formato "Empresa que será de nossa responsabilidade a partir de data: razão social, CNPJ, regime, contato da empresa (nome e telefone) e escritório antigo". O aviso de baixa segue "Empresa que não será de nossa responsabilidade a partir de data: razão social, CNPJ, escritório que assume e contato dele".
- **CNPJ que já é Cliente** barra a ficha de transferência e leva ao Cliente; se estiver inativo, a via é a ficha de alteração (reativação, ADR 0022). CNPJ com ficha de abertura ou transferência em andamento também barra e aponta para ela.
- Não há cadastro de escritórios; documentos e providências da transferência são os já decididos (catálogos), com os 30 dias contados da data de início.

## Alternativa descartada

Segunda confirmação extra, por um botão à parte: repetiria a mesma pessoa e o mesmo ato, e a trilha da ficha já registra quem confirmou.

## Consequências

- `clientes` ganha data de início, origem e escritório antigo; o predicado de Cliente ativo passa a olhar as duas datas num só lugar (ADR 0022).
- Os jobs de envio precisam respeitar o início retroativo (mês de início) ao calcular atraso.
- O tipo de aviso "novo cliente transferido" é um a mais na spec #359.
