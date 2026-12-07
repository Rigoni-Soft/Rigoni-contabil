# Contrato: Catálogo de serviços do cliente

`shared/kernel/servicos-do-cliente.ts` é a lista única dos serviços do cliente que não são documento contratual,
lida pela URA (`MENU_DA_URA`), pelo caso de uso de envio, pelo schema da Server Action e pelo painel do
Atendimento. Serviço novo entra aqui.

## O que a tela recebe

```ts
SERVICOS_DO_CLIENTE: ReadonlyArray<{
  id: "das" | "parcelamento" | "cnd"; // também o `tipo` do envio
  rotulo: string;
  tipoDeEnvio: "das" | "guia_parcelamento" | null; // Destino de envio; a CND não tem
  pedeTipoEMes: boolean;
}>
```

A ordem do catálogo é a ordem dos botões. O ícone é da tela, não do catálogo. O contrato social e as alterações são
documentos do Cliente e continuam vindo da conversa.

## CND

Segue pausada como antes (fora do menu da URA, recusada no envio, botão desabilitado). O catálogo não cria chave de
disponibilidade: a chave única é a da #438.
