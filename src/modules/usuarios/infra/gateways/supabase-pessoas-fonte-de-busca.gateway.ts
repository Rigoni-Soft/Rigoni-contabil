import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { pessoaDaBuscaRowSchema } from "@/modules/usuarios/infra/dtos/perfil-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import {
  TIPO_PESSOA,
  type ConsultaDeBusca,
  type FonteDeBuscaPort,
  type ItemDaBusca,
} from "@/shared/kernel/busca";
import { err, ok, type Result } from "@/shared/kernel/result";

function falha(detalhe: string): Result<never, AppError> {
  console.error("Falha ao buscar pessoas:", detalhe);
  return err(new ConsultaError("Falha ao buscar pessoas."));
}

export class SupabasePessoasFonteDeBusca implements FonteDeBuscaPort {
  readonly tipo = TIPO_PESSOA;

  constructor(private readonly supabase: SupabaseClient) {}

  async buscar({ padroes, limite }: ConsultaDeBusca): Promise<Result<ItemDaBusca[], AppError>> {
    let consulta = this.supabase.from("perfis").select("id, nome, setor, papel");
    for (const padrao of padroes) consulta = consulta.filter("busca_texto", "imatch", padrao);
    const { data, error } = await consulta.order("nome").limit(limite);
    if (error) return falha(error.message);

    const linhas = z.array(pessoaDaBuscaRowSchema).safeParse(data);
    if (!linhas.success) return falha(linhas.error.message);

    return ok(
      linhas.data.map(({ id, nome, setor, papel }) => ({
        id,
        titulo: nome,
        dados: { setor, papel },
      })),
    );
  }
}
