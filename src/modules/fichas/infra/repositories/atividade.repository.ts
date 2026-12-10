import type { SupabaseClient } from "@supabase/supabase-js";

import type { AtividadeRepository } from "@/modules/fichas/application/ports/out/atividade.repository";
import type { AtividadeDaTabela } from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import {
  atividadeRowSchema,
  COLUNAS_DA_ATIVIDADE,
} from "@/modules/fichas/infra/dtos/atividade-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class SupabaseAtividadeRepository implements AtividadeRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async buscarPorCnae(cnae: string): Promise<Result<AtividadeDaTabela | null, AppError>> {
    const { data, error } = await this.supabase
      .from("atividades_cnae")
      .select(COLUNAS_DA_ATIVIDADE)
      .eq("cnae", cnae)
      .maybeSingle();
    if (error) return err(new ConsultaError(`Erro ao buscar a atividade: ${error.message}`));
    if (!data) return ok(null);

    const lida = atividadeRowSchema.safeParse(data);
    if (!lida.success) return err(new ConsultaError("A atividade veio num formato inesperado."));
    return ok({
      cnae: lida.data.cnae,
      descricao: lida.data.descricao,
      regimePossivel: lida.data.regime_possivel,
      anexos: lida.data.anexos,
      elegivelFatorR: lida.data.elegivel_fator_r,
    });
  }
}
