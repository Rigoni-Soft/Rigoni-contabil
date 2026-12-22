import type { SupabaseClient } from "@supabase/supabase-js";

import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const BUCKET_DAS_FICHAS = "fichas";
const LOTE_DA_LISTAGEM = 100;

export class SupabaseArquivoDaFichaStorageGateway implements ArquivoDaFichaStorage {
  constructor(private readonly supabase: SupabaseClient) {}

  async enviar(caminho: string, arquivo: File): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.storage.from(BUCKET_DAS_FICHAS).upload(caminho, arquivo);
    if (error) {
      console.error("Falha ao enviar o arquivo da Ficha ao Storage:", caminho, error.message);
      return err(new PersistenciaError("Não foi possível enviar o arquivo."));
    }
    return ok(undefined);
  }

  async link(caminho: string, segundos: number): Promise<Result<string, AppError>> {
    const { data, error } = await this.supabase.storage
      .from(BUCKET_DAS_FICHAS)
      .createSignedUrl(caminho, segundos);
    if (error || !data?.signedUrl) {
      return err(new PersistenciaError("Não foi possível abrir o arquivo."));
    }
    return ok(data.signedUrl);
  }

  async remover(caminhos: string[]): Promise<Result<void, AppError>> {
    if (caminhos.length === 0) return ok(undefined);
    const { data, error } = await this.supabase.storage.from(BUCKET_DAS_FICHAS).remove(caminhos);
    if (error || data?.length !== caminhos.length) {
      return err(
        new PersistenciaError(
          `Não foi possível remover o arquivo: ${error?.message ?? "nem todos removidos"}`,
        ),
      );
    }
    return ok(undefined);
  }

  async removerTodosDaFicha(fichaId: string): Promise<Result<void, AppError>> {
    const armazenamento = this.supabase.storage.from(BUCKET_DAS_FICHAS);
    for (;;) {
      const { data, error } = await armazenamento.list(fichaId, { limit: LOTE_DA_LISTAGEM });
      if (error) {
        return err(new PersistenciaError(`Não foi possível listar os arquivos: ${error.message}`));
      }
      if (!data?.length) return ok(undefined);
      const removidos = await this.remover(data.map((arquivo) => `${fichaId}/${arquivo.name}`));
      if (!removidos.ok) return removidos;
    }
  }
}
