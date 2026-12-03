import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  SetorComPessoas,
  SetoresDoAdmRepository,
  SetorRepository,
} from "@/modules/setores/application/ports/out/setor.repository";
import type { Setor } from "@/modules/setores/domain/entities/setor.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const setorRowSchema = z.array(
  z.object({ slug: z.string(), nome: z.string(), ativo: z.boolean(), recepcao: z.boolean() }),
);

const setorDoAdmRowSchema = z.array(
  z.object({
    slug: z.string(),
    nome: z.string(),
    ativo: z.boolean(),
    recepcao: z.boolean(),
    lider: z.string().nullable(),
    pessoas_ativas: z.number().int(),
  }),
);

export class SupabaseSetorRepository implements SetorRepository, SetoresDoAdmRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listarTodos(): Promise<Result<Setor[], AppError>> {
    const { data, error } = await this.supabase
      .from("setores")
      .select("slug, nome, ativo, recepcao");
    if (error) return err(new PersistenciaError(`Falha ao listar Setores: ${error.message}`));

    const linhas = setorRowSchema.safeParse(data);
    if (!linhas.success)
      return err(new PersistenciaError("Lista de Setores em formato inesperado."));
    return ok(linhas.data);
  }

  async listarComPessoas(): Promise<Result<SetorComPessoas[], AppError>> {
    const { data, error } = await this.supabase.rpc("listar_setores_do_adm");
    if (error?.code === "42501") return err(new ForbiddenError(error.message));
    if (error) return err(new PersistenciaError(`Falha ao listar Setores: ${error.message}`));

    const linhas = setorDoAdmRowSchema.safeParse(data);
    if (!linhas.success)
      return err(new PersistenciaError("Lista de Setores em formato inesperado."));
    return ok(
      linhas.data.map(({ pessoas_ativas, ...setor }) => ({
        ...setor,
        pessoasAtivas: pessoas_ativas,
      })),
    );
  }
}
