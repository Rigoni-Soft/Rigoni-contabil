import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  ConsultaDeProvidenciasEmAbertoDto,
  ContagensDoDashboardDoSocietarioDto,
  PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import type { DashboardDoSocietarioRepository } from "@/modules/fichas/application/ports/out/dashboard-do-societario.repository";
import {
  contagensDoDashboardRowSchema,
  paginaDeProvidenciasEmAbertoRowSchema,
} from "@/modules/fichas/infra/dtos/dashboard-do-societario-row.dto";
import {
  PG_PARAMETRO_INVALIDO,
  PG_SEM_PERMISSAO,
} from "@/modules/fichas/infra/mappers/erro-do-banco.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const FORMATO_INESPERADO = "O dashboard do Societário veio num formato inesperado.";

function erroDaLeitura(codigo: string | undefined, mensagem: string): AppError {
  if (codigo === PG_SEM_PERMISSAO) {
    return new ForbiddenError("Só o Admin, o ADM e o Societário veem o dashboard do Societário.");
  }
  if (codigo === PG_PARAMETRO_INVALIDO) return new ValidationError("A consulta não é válida.");
  return new ConsultaError(`Erro ao ler o dashboard do Societário: ${mensagem}`);
}

export class SupabaseDashboardDoSocietarioRepository implements DashboardDoSocietarioRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async contagens(): Promise<Result<ContagensDoDashboardDoSocietarioDto, AppError>> {
    const { data, error } = await this.supabase.rpc("contagens_do_dashboard_do_societario");
    if (error) return err(erroDaLeitura(error.code, error.message));
    const lida = contagensDoDashboardRowSchema.safeParse(data);
    return lida.success ? ok(lida.data) : err(new ConsultaError(FORMATO_INESPERADO));
  }

  async providenciasEmAberto(
    consulta: ConsultaDeProvidenciasEmAbertoDto,
  ): Promise<Result<PaginaDeProvidenciasEmAbertoDto, AppError>> {
    const { data, error } = await this.supabase.rpc("providencias_em_aberto_do_societario", {
      p_filtro: consulta.filtro,
      p_pagina: consulta.pagina,
      p_limite: consulta.limite,
    });
    if (error) return err(erroDaLeitura(error.code, error.message));
    const lida = paginaDeProvidenciasEmAbertoRowSchema.safeParse(data);
    if (!lida.success) return err(new ConsultaError(FORMATO_INESPERADO));
    return ok({
      ...lida.data,
      itens: lida.data.itens.map((item) => ({
        ...item,
        providencias: item.providencias.map((providencia) => ({
          ...providencia,
          vencida: providencia.vencida === true,
        })),
      })),
    });
  }
}
