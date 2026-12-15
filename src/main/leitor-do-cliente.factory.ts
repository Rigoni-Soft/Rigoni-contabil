import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { dadosDoClienteComoPassos } from "@/modules/fichas/application/mappers/dados-do-cliente-como-passos.mapper";
import type {
  DadosAtuaisDoClienteDto,
  LeitorDoClientePort,
} from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const SEM_PERMISSAO = "42501";

/** Lê os dados da Ficha do Cliente pela RPC, com o acesso do ator (valores só a quem os vê). */
export class SupabaseLeitorDoClienteAdapter implements LeitorDoClientePort {
  constructor(private readonly supabase: SupabaseClient) {}

  async ler(clienteId: string): Promise<Result<DadosAtuaisDoClienteDto | null, AppError>> {
    const { data, error } = await this.supabase.rpc("ler_dados_da_ficha_do_cliente", {
      p_cliente_id: clienteId,
    });
    if (error?.code === SEM_PERMISSAO) {
      return err(new ForbiddenError("Você não lê os dados deste Cliente."));
    }
    if (error) return err(new ConsultaError("Não foi possível ler os dados do Cliente."));
    return ok(data ? dadosDoClienteComoPassos(clienteId, data) : null);
  }
}
