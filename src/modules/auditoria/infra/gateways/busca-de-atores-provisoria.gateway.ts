import type { SupabaseClient } from "@supabase/supabase-js";

import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { BuscaDeAtoresPort } from "@/modules/auditoria/application/ports/out/busca-de-atores.provider";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { casaComTodasAsPalavras } from "@/shared/kernel/texto";

const LIMITE_DA_LISTA = 20;

/**
 * PROVISÓRIO: faz o papel da fonte de pessoas do módulo `busca` (ADR 0017) enquanto ele não existe.
 * Lê `perfis` com a sessão do usuário (RLS) e casa em memória; sai quando o módulo `busca` entrar,
 * trocando só este adaptador no `main`.
 */
export class BuscaDeAtoresProvisoriaGateway implements BuscaDeAtoresPort {
  constructor(private readonly supabase: SupabaseClient) {}

  async buscar(termo: string): Promise<Result<AtorEncontradoDto[], AppError>> {
    const { data, error } = await this.supabase
      .from("perfis")
      .select("id, nome, setor, papel")
      .order("nome");
    if (error) return err(new PersistenciaError(`Falha ao buscar atores: ${error.message}`));

    return ok(
      data
        .filter((perfil) => casaComTodasAsPalavras(String(perfil.nome), termo))
        .slice(0, LIMITE_DA_LISTA)
        .map((perfil) => ({
          id: String(perfil.id),
          nome: String(perfil.nome),
          setor: String(perfil.setor),
          papel: String(perfil.papel),
        })),
    );
  }
}
