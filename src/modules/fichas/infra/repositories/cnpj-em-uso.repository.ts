import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { CnpjEmUsoRepository } from "@/modules/fichas/application/ports/out/cnpj-em-uso.repository";
import type { LocalDoCnpj } from "@/modules/fichas/domain/services/cnpj-em-uso.service";
import { erroDoBanco, PG_SEM_PERMISSAO } from "@/modules/fichas/infra/mappers/erro-do-banco.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const ondeSchema = z
  .discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("cliente"), id: z.uuid().optional(), ativo: z.boolean() }),
    z.object({ tipo: z.literal("ficha"), id: z.uuid().optional() }),
  ])
  .nullable();

export class SupabaseCnpjEmUsoRepository implements CnpjEmUsoRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async onde(cnpj: string, exceto?: string): Promise<Result<LocalDoCnpj | null, AppError>> {
    const { data, error } = await this.supabase.rpc("onde_esta_o_cnpj", {
      p_cnpj: cnpj,
      p_ficha_exceto: exceto ?? null,
    });
    if (error) {
      return err(
        erroDoBanco(
          error.code,
          { [PG_SEM_PERMISSAO]: new ForbiddenError("Você não consulta o CNPJ.") },
          "Não foi possível conferir o CNPJ. Tente novamente.",
        ),
      );
    }
    const lido = ondeSchema.safeParse(data);
    if (!lido.success) return err(new ConsultaError("Resposta inesperada ao conferir o CNPJ."));
    return ok(lido.data);
  }
}
