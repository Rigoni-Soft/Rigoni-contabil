import "server-only";

import { makeConsultarClienteDoSocietario } from "@/main/clientes.factory";

import { clienteParaOSocietario } from "./cliente-do-societario.presenter";

export async function carregarClienteDoSocietario(clienteId: string) {
  const lido = await (await makeConsultarClienteDoSocietario()).execute(clienteId);
  if (!lido.ok) {
    console.error(lido.error);
    return { falhou: true, cliente: null };
  }
  return { falhou: false, cliente: lido.value && clienteParaOSocietario(lido.value) };
}
