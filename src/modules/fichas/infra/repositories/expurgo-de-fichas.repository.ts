import type { SupabaseClient } from "@supabase/supabase-js";

import type { ExpurgoDeFichasRepository } from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
import { fichasParaExpurgoRowSchema } from "@/modules/fichas/infra/dtos/expurgo-de-fichas-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class SupabaseExpurgoDeFichasRepository implements ExpurgoDeFichasRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  listarCanceladasParaExpurgo(limite: number): Promise<Result<string[], AppError>> {
    return this.listarFichas("fichas_canceladas_para_expurgo", limite, "as Fichas a expurgar");
  }

  listarComArquivosAApagar(limite: number): Promise<Result<string[], AppError>> {
    return this.listarFichas(
      "fichas_com_arquivos_a_apagar",
      limite,
      "as Fichas com arquivos a apagar",
    );
  }

  async expurgar(fichaId: string): Promise<Result<boolean, AppError>> {
    const { data, error } = await this.supabase.rpc("expurgar_ficha_cancelada", {
      p_ficha_id: fichaId,
    });
    if (error)
      return err(new PersistenciaError(`Não foi possível expurgar a Ficha: ${error.message}`));
    return ok(data === true);
  }

  async concluirArquivosApagados(fichaId: string): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("concluir_arquivos_da_ficha_apagados", {
      p_ficha_id: fichaId,
    });
    if (error)
      return err(
        new PersistenciaError(`Não foi possível concluir a limpeza dos arquivos: ${error.message}`),
      );
    return ok(undefined);
  }

  private async listarFichas(
    funcao: string,
    limite: number,
    oQue: string,
  ): Promise<Result<string[], AppError>> {
    const { data, error } = await this.supabase.rpc(funcao, { p_limite: limite });
    if (error) return err(new ConsultaError(`Erro ao listar ${oQue}: ${error.message}`));
    const lidas = fichasParaExpurgoRowSchema.safeParse(data);
    if (!lidas.success) return err(new ConsultaError(`Formato inesperado ao listar ${oQue}.`));
    return ok(lidas.data.map((linha) => linha.ficha_id));
  }
}
