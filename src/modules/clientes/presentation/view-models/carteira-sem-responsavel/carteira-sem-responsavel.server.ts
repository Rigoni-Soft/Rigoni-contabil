import "server-only";

import { makeCarteiraSemResponsavel } from "@/main/clientes.factory";
import { podeVerSemResponsavel } from "@/shared/kernel/responsavel";

type Ator = { papel: string; setor: string };

export async function carregarContagemSemResponsavel({ papel, setor }: Ator, doSetor: string) {
  if (!podeVerSemResponsavel(papel, setor, doSetor)) return null;
  return (await makeCarteiraSemResponsavel()).contar(doSetor);
}

export async function carregarPaginaSemResponsavel(
  { papel, setor }: Ator,
  doSetor: string,
  pagina: number,
) {
  if (!podeVerSemResponsavel(papel, setor, doSetor)) return null;
  return (await makeCarteiraSemResponsavel()).listarPagina(doSetor, pagina);
}

export async function carregarSetoresSemResponsavel({ papel, setor }: Ator, clienteId: string) {
  if (!podeVerSemResponsavel(papel, setor, setor)) return null;
  return (await makeCarteiraSemResponsavel()).setoresDoCliente(clienteId);
}
