import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseServer } from "@/main/supabase-server.factory";
import type { ListarSetoresDaNavegacaoPort } from "@/modules/setores/application/ports/in/listar-setores-da-navegacao.provider";
import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import type { SetorEhRecepcaoPort } from "@/modules/setores/application/ports/in/setor-eh-recepcao.provider";
import { ListarSetoresDaNavegacao } from "@/modules/setores/application/use-cases/listar-setores-da-navegacao.use-case";
import { ListarSetores } from "@/modules/setores/application/use-cases/listar-setores.use-case";
import { SetorEhRecepcao } from "@/modules/setores/application/use-cases/setor-eh-recepcao.use-case";
import { ConsoleRegistroDeErrosGateway } from "@/modules/setores/infra/gateways/console-registro-de-erros.gateway";
import { SupabaseSetorRepository } from "@/modules/setores/infra/repositories/setor.repository";

export function makeListarSetoresCom(supabase: SupabaseClient): ListarSetoresPort {
  return new ListarSetores(
    new SupabaseSetorRepository(supabase),
    new ConsoleRegistroDeErrosGateway(),
  );
}

export async function makeListarSetores(): Promise<ListarSetoresPort> {
  return makeListarSetoresCom(await createSupabaseServer());
}

export function makeSetorEhRecepcao(setores: ListarSetoresPort): SetorEhRecepcaoPort {
  return new SetorEhRecepcao(setores);
}

export function makeListarSetoresDaNavegacao(
  setores: ListarSetoresPort,
): ListarSetoresDaNavegacaoPort {
  return new ListarSetoresDaNavegacao(setores);
}
