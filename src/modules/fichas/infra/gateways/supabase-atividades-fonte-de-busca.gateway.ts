import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import {
  atividadeRowSchema,
  COLUNAS_DA_ATIVIDADE,
} from "@/modules/fichas/infra/dtos/atividade-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import {
  TIPO_ATIVIDADE,
  type ConsultaDeBusca,
  type FonteDeBuscaPort,
  type ItemDaBusca,
} from "@/shared/kernel/busca";
import { formatarCnae } from "@/shared/kernel/cnae";
import { err, ok, type Result } from "@/shared/kernel/result";

function falha(detalhe: string): Result<never, AppError> {
  console.error("Falha ao buscar atividades:", detalhe);
  return err(new ConsultaError("Falha ao buscar atividades."));
}

export class SupabaseAtividadesFonteDeBusca implements FonteDeBuscaPort {
  readonly tipo = TIPO_ATIVIDADE;

  constructor(private readonly supabase: SupabaseClient) {}

  async buscar({ padroes, limite }: ConsultaDeBusca): Promise<Result<ItemDaBusca[], AppError>> {
    let consulta = this.supabase.from("atividades_cnae").select(COLUNAS_DA_ATIVIDADE);
    for (const padrao of padroes) consulta = consulta.filter("busca_texto", "imatch", padrao);
    const { data, error } = await consulta.order("cnae").limit(limite);
    if (error) return falha(error.message);

    const linhas = z.array(atividadeRowSchema).safeParse(data);
    if (!linhas.success) return falha(linhas.error.message);

    return ok(
      linhas.data.map((linha) => ({
        id: linha.cnae,
        titulo: linha.descricao,
        subtitulo: formatarCnae(linha.cnae),
        dados: {
          regime: linha.regime_possivel,
          anexos: linha.anexos.join(","),
          fatorR: String(linha.elegivel_fator_r),
        },
      })),
    );
  }
}
