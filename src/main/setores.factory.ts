import "server-only";

import { createSupabaseServer } from "@/main/supabase-server.factory";
import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import { ListarSetores } from "@/modules/setores/application/use-cases/listar-setores.use-case";
import { SetorEhRecepcao } from "@/modules/setores/application/use-cases/setor-eh-recepcao.use-case";
import { SupabaseSetorRepository } from "@/modules/setores/infra/repositories/setor.repository";

export async function makeListarSetores(): Promise<ListarSetoresPort> {
  return new ListarSetores(new SupabaseSetorRepository(await createSupabaseServer()));
}

export function makeSetorEhRecepcao(setores: ListarSetoresPort): SetorEhRecepcao {
  return new SetorEhRecepcao(setores);
}
