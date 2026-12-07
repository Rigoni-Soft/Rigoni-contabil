import "server-only";

import { makeListarPessoas } from "@/main/usuarios.factory";

export async function carregarPessoas() {
  const listarPessoas = await makeListarPessoas();
  return listarPessoas.execute({});
}
