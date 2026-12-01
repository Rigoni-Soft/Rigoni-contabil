# ADR 0018 — A entrega de documento ao Cliente funciona fora do Atendimento

**Status:** aceita (2026-11-27) — mapa #343; o mecanismo do template universal fica a fechar na aprovação da spec

## Contexto

Os Serviços do cliente (contrato social, alterações, guia de imposto, guia de parcelamento) só existem dentro de um
Atendimento: o caso de uso exige o Atendimento e manda ao telefone dele. O autor quer os mesmos botões em toda tela de
"Editar cadastro operacional", enviando ao Cliente pela forma de envio e pelo Contato que o cadastro já tem. Nessa tela
não há Atendimento, e o envio automático (jobs de DAS e parcelamento) já escolhe o destino pelos Destinos de envio.

## Decisão

- **A entrega é um módulo próprio**: entrega o documento ao Cliente a partir do Cliente, do documento e do destino. O
  Atendimento e a tela de cadastro são dois adapters; autorização, mensagem no Atendimento e auditoria ficam no adapter.
- **Destino no cadastro**: os Destinos de envio do Setor da tela. O ADM, que não tem Tipos de envio nem Destinos, usa o
  primeiro Contato na ordem: do ADM, de outros Setores, e por último os Contatos URA (o mais antigo de cada grupo). Sem
  Contato com canal, a entrega é recusada com motivo.
- **Janela de 24h**: um único template universal reabre a janela, em vez de um por serviço; o documento sai em seguida. O
  mecanismo (entrega pendente até o Cliente responder, ou documento no próprio template) é fechado na spec.
- **CND pausada** em todos os canais (URA, Atendimento e Editar cadastro) por uma chave única, até segunda ordem.
- Cada entrega é auditada (sucesso, recusa e falha); o PDF da guia não é guardado.

## Alternativa descartada

Só baixar o documento na tela de cadastro: não é o que o autor pediu, que o botão envie ao Cliente.

## Consequências

- O Contato URA, que era só rótulo, passa a ser o último recurso do envio acionado pelo ADM.
- O caminho manual deixa de usar só o telefone do Atendimento e passa a poder usar os Destinos, o que concilia os dois
  caminhos de "quem recebe" sem contradizer os ADRs 0009 e 0013.
- Pede aprovação externa de um template universal no provedor de mensagens.
