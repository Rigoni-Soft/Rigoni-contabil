import "server-only";

import { createSupabaseServer } from "@/main/supabase-server.factory";
import type { BuscarPort } from "@/modules/busca/application/ports/in/buscar.provider";
import { Buscar } from "@/modules/busca/application/use-cases/buscar.use-case";
import { SupabaseAtividadesFonteDeBusca } from "@/modules/fichas/infra/gateways/supabase-atividades-fonte-de-busca.gateway";
import { SupabaseFichasFonteDeBusca } from "@/modules/fichas/infra/gateways/supabase-fichas-fonte-de-busca.gateway";
import { SupabasePessoasFonteDeBusca } from "@/modules/usuarios/infra/gateways/supabase-pessoas-fonte-de-busca.gateway";

export async function makeBuscar(): Promise<BuscarPort> {
  const supabase = await createSupabaseServer();
  return new Buscar([new SupabasePessoasFonteDeBusca(supabase)]);
}

export async function makeBuscarAtividade(): Promise<BuscarPort> {
  const supabase = await createSupabaseServer();
  return new Buscar([new SupabaseAtividadesFonteDeBusca(supabase)]);
}

export async function makeBuscarFicha(): Promise<BuscarPort> {
  const supabase = await createSupabaseServer();
  return new Buscar([new SupabaseFichasFonteDeBusca(supabase)]);
}
