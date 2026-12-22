import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { resumoRowSchema } from "@/modules/fichas/infra/dtos/ficha-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import {
  TIPO_FICHA,
  type ConsultaDeBusca,
  type FonteDeBuscaPort,
  type ItemDaBusca,
} from "@/shared/kernel/busca";
import { err, ok, type Result } from "@/shared/kernel/result";

const SEM_NOME = "Formulário sem nome";

function falha(detalhe: string): Result<never, AppError> {
  console.error("Falha ao buscar formulários:", detalhe);
  return err(new ConsultaError("Falha ao buscar formulários."));
}

function nomeDaEmpresa(passos: z.infer<typeof resumoRowSchema>["ficha_passos"]): string {
  const razaoSocial = passos.find((passo) => passo.passo === "empresa")?.dados.razaoSocial;
  const primeiro = Array.isArray(razaoSocial) ? razaoSocial[0] : null;
  return typeof primeiro === "string" && primeiro.trim() !== "" ? primeiro : SEM_NOME;
}

export class SupabaseFichasFonteDeBusca implements FonteDeBuscaPort {
  readonly tipo = TIPO_FICHA;

  constructor(private readonly supabase: SupabaseClient) {}

  async buscar({ padroes, limite }: ConsultaDeBusca): Promise<Result<ItemDaBusca[], AppError>> {
    let consulta = this.supabase
      .from("fichas")
      .select(
        "id, tipo, estado, verificada_em, criada_em, atualizada_em, ficha_passos(passo, dados)",
      )
      .eq("ficha_passos.passo", "empresa");
    for (const padrao of padroes) consulta = consulta.filter("busca_texto", "imatch", padrao);
    const { data, error } = await consulta.order("criada_em", { ascending: false }).limit(limite);
    if (error) return falha(error.message);

    const linhas = z.array(resumoRowSchema).safeParse(data);
    if (!linhas.success) return falha(linhas.error.message);

    return ok(
      linhas.data.map((linha) => ({
        id: linha.id,
        titulo: nomeDaEmpresa(linha.ficha_passos),
        dados: {
          tipo: linha.tipo,
          estado: linha.estado,
          verificada: linha.verificada_em ? "sim" : "",
        },
      })),
    );
  }
}
