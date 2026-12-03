import "server-only";

import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseServer } from "@/main/supabase-server.factory";
import { makeObterSessao } from "@/main/usuarios.factory";
import type { ListarSetoresDaNavegacaoPort } from "@/modules/setores/application/ports/in/listar-setores-da-navegacao.provider";
import type { ListarSetoresDoAdmPort } from "@/modules/setores/application/ports/in/listar-setores-do-adm.provider";
import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import type { SetorEhRecepcaoPort } from "@/modules/setores/application/ports/in/setor-eh-recepcao.provider";
import type {
  AtorDaSessaoDto,
  SessaoPort,
} from "@/modules/setores/application/ports/out/sessao.provider";
import { ListarSetoresDaNavegacao } from "@/modules/setores/application/use-cases/listar-setores-da-navegacao.use-case";
import { ListarSetoresDoAdm } from "@/modules/setores/application/use-cases/listar-setores-do-adm.use-case";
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

const listarSetoresDaRequisicao = cache(async () =>
  makeListarSetoresCom(await createSupabaseServer()).execute(),
);

export function makeListarSetores(): ListarSetoresPort {
  return { execute: listarSetoresDaRequisicao };
}

const atorDaSessao = cache(async (): Promise<AtorDaSessaoDto | null> => {
  const usuario = await (await makeObterSessao()).execute();
  return usuario ? { papel: usuario.papel, setor: usuario.setor } : null;
});

function sessaoViaUsuarios(): SessaoPort {
  return { usuarioAtual: atorDaSessao };
}

export function makeSetorEhRecepcao(setores: ListarSetoresPort): SetorEhRecepcaoPort {
  return new SetorEhRecepcao(setores);
}

export async function makeListarSetoresDoAdm(): Promise<ListarSetoresDoAdmPort> {
  return new ListarSetoresDoAdm(
    new SupabaseSetorRepository(await createSupabaseServer()),
    sessaoViaUsuarios(),
    new ConsoleRegistroDeErrosGateway(),
  );
}

export function makeListarSetoresDaNavegacao(): ListarSetoresDaNavegacaoPort {
  return new ListarSetoresDaNavegacao(makeListarSetores(), sessaoViaUsuarios());
}
