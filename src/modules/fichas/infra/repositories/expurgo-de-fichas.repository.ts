import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  ExpurgoDeFichasRepository,
  FichaParaExpurgoDto,
} from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const candidatasSchema = z.array(z.object({ ficha_id: z.string(), caminhos: z.array(z.string()) }));

export class SupabaseExpurgoDeFichasRepository implements ExpurgoDeFichasRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listarCanceladasParaExpurgo(
    limite: number,
  ): Promise<Result<FichaParaExpurgoDto[], AppError>> {
    const { data, error } = await this.supabase.rpc("fichas_canceladas_para_expurgo", {
      p_limite: limite,
    });
    if (error)
      return err(new ConsultaError(`Erro ao listar as Fichas a expurgar: ${error.message}`));
    const lidas = candidatasSchema.safeParse(data);
    if (!lidas.success)
      return err(new ConsultaError("As Fichas a expurgar vieram num formato inesperado."));
    return ok(lidas.data.map((linha) => ({ fichaId: linha.ficha_id, caminhos: linha.caminhos })));
  }

  async expurgar(fichaId: string): Promise<Result<boolean, AppError>> {
    const { data, error } = await this.supabase.rpc("expurgar_ficha_cancelada", {
      p_ficha_id: fichaId,
    });
    if (error)
      return err(new PersistenciaError(`Não foi possível expurgar a Ficha: ${error.message}`));
    return ok(data === true);
  }
}
