import type { SupabaseClient } from "@supabase/supabase-js";

import type { LinkDeArquivoPort } from "@/modules/fichas/application/ports/out/link-de-arquivo.provider";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const BUCKET_DAS_FICHAS = "fichas";

export class SupabaseLinkDeArquivoGateway implements LinkDeArquivoPort {
  constructor(private readonly supabase: SupabaseClient) {}

  async link(caminho: string, segundos: number): Promise<Result<string, AppError>> {
    const { data, error } = await this.supabase.storage
      .from(BUCKET_DAS_FICHAS)
      .createSignedUrl(caminho, segundos);
    if (error || !data?.signedUrl) {
      return err(new PersistenciaError("Não foi possível abrir o arquivo."));
    }
    return ok(data.signedUrl);
  }
}
