import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  CarteiraSemResponsavelQueryPort,
  LinhaSemResponsavelRow,
} from "@/modules/clientes/application/ports/out/carteira-sem-responsavel.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const linhaSchema = z.object({
  cliente_id: z.string(),
  empresa: z.string(),
  cnpj: z.string(),
  sem_responsavel_desde: z.string().nullable(),
  retirado_por: z.string().nullable(),
});

const MENSAGEM = "Falha ao ler os Clientes sem Responsável.";

type Resposta = { data: unknown; error: { code?: string; message: string } | null };

function ler<T>({ data, error }: Resposta, schema: z.ZodType<T>): Result<T, AppError> {
  if (error?.code === "42501") return err(new ForbiddenError("Ação não permitida."));
  const lido = schema.safeParse(data);
  if (!error && lido.success) return ok(lido.data);
  console.error(MENSAGEM, error?.message ?? lido.error?.message);
  return err(new ConsultaError(MENSAGEM));
}

export class SupabaseCarteiraSemResponsavelGateway implements CarteiraSemResponsavelQueryPort {
  constructor(private readonly supabase: SupabaseClient) {}

  async contar(setor: string): Promise<Result<number, AppError>> {
    return ler(await this.supabase.rpc("contar_sem_responsavel", { p_setor: setor }), z.number());
  }

  async listarPagina(
    setor: string,
    pagina: number,
    tamanho: number,
  ): Promise<Result<LinhaSemResponsavelRow[], AppError>> {
    const resposta = await this.supabase.rpc("pagina_sem_responsavel", {
      p_setor: setor,
      p_pagina: pagina,
      p_tamanho: tamanho,
    });
    const lidas = ler(resposta, z.array(linhaSchema));
    if (!lidas.ok) return lidas;
    return ok(
      lidas.value.map((linha) => ({
        clienteId: linha.cliente_id,
        empresa: linha.empresa,
        cnpj: linha.cnpj,
        semResponsavelDesde: linha.sem_responsavel_desde,
        retiradoPorId: linha.retirado_por,
      })),
    );
  }

  async setoresDoCliente(clienteId: string): Promise<Result<string[], AppError>> {
    const resposta = await this.supabase.rpc("setores_sem_responsavel", {
      p_cliente_id: clienteId,
    });
    return ler(resposta, z.array(z.string()));
  }
}
