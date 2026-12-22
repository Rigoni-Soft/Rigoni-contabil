import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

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

const registroSchema = z.record(z.string(), z.unknown());
const retratoSchema = z.looseObject({
  empresa: registroSchema,
  endereco: registroSchema.nullish(),
  atividades: z.array(registroSchema).nullish(),
  socios: z.array(registroSchema).nullish(),
  valores: registroSchema.nullish(),
});

export class SupabaseLeitorDoClienteGateway implements LeitorDoClientePort {
  constructor(private readonly supabase: SupabaseClient) {}

  async ler(clienteId: string): Promise<Result<DadosAtuaisDoClienteDto | null, AppError>> {
    const { data, error } = await this.supabase.rpc("ler_dados_da_ficha_do_cliente", {
      p_cliente_id: clienteId,
    });
    if (error?.code === SEM_PERMISSAO) {
      return err(new ForbiddenError("Você não lê os dados deste Cliente."));
    }
    if (error) return err(new ConsultaError("Não foi possível ler os dados do Cliente."));
    if (!data) return ok(null);
    const retrato = retratoSchema.safeParse(data);
    if (!retrato.success) {
      return err(new ConsultaError("Os dados do Cliente vieram num formato inesperado."));
    }
    return ok(dadosDoClienteComoPassos(clienteId, retrato.data));
  }
}
