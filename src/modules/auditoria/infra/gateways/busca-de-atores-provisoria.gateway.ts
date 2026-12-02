import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { BuscaDeAtoresPort } from "@/modules/auditoria/application/ports/out/busca-de-atores.provider";
import { perfilDeAtorRowSchema } from "@/modules/auditoria/infra/dtos/perfil-de-ator-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { casaComTodasAsPalavras } from "@/shared/kernel/texto";

const LIMITE_DA_LISTA = 20;

function falha(detalhe: string): Result<never, AppError> {
  console.error("Falha ao buscar atores:", detalhe);
  return err(new ConsultaError("Falha ao buscar atores."));
}

// TODO(#404): trocar pela fonte de pessoas do módulo busca (ADR 0017) quando ele existir
export class BuscaDeAtoresProvisoriaGateway implements BuscaDeAtoresPort {
  constructor(private readonly supabase: SupabaseClient) {}

  async buscar(termo: string): Promise<Result<AtorEncontradoDto[], AppError>> {
    const { data, error } = await this.supabase
      .from("perfis")
      .select("id, nome, setor, papel")
      .order("nome");
    if (error) return falha(error.message);

    const linhas = z.array(perfilDeAtorRowSchema).safeParse(data);
    if (!linhas.success) return falha(linhas.error.message);

    return ok(
      linhas.data
        .filter((perfil) => casaComTodasAsPalavras(perfil.nome, termo))
        .slice(0, LIMITE_DA_LISTA),
    );
  }
}
