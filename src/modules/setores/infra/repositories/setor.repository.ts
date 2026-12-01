import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { SetorRepository } from "@/modules/setores/application/ports/out/setor.repository";
import type { Setor } from "@/modules/setores/domain/entities/setor.entity";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const setorRowSchema = z.array(
  z.object({ slug: z.string(), nome: z.string(), ativo: z.boolean(), recepcao: z.boolean() }),
);

export class SupabaseSetorRepository implements SetorRepository {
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
}
