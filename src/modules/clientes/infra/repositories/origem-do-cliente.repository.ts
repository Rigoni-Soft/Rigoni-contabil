import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { OrigemDoClienteDto } from "@/modules/clientes/application/dtos/origem-do-cliente.dto";
import type { OrigemDoClienteRepository } from "@/modules/clientes/application/ports/out/origem-do-cliente.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const linhaSchema = z.object({
  origem: z.enum(["abertura", "transferencia"]).nullable(),
  escritorio_antigo: z.string().nullable(),
  data_inicio_responsabilidade: z.string().nullable(),
  data_fim_responsabilidade: z.string().nullable(),
});

export class SupabaseOrigemDoClienteRepository implements OrigemDoClienteRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async obter(clienteId: string): Promise<Result<OrigemDoClienteDto | null, AppError>> {
    const { data, error } = await this.supabase
      .from("clientes")
      .select("origem, escritorio_antigo, data_inicio_responsabilidade, data_fim_responsabilidade")
      .eq("id", clienteId)
      .maybeSingle();
    if (error) return err(new ConsultaError("Não foi possível ler a origem do Cliente."));
    if (!data) return ok(null);
    const lida = linhaSchema.safeParse(data);
    if (!lida.success)
      return err(new ConsultaError("A origem do Cliente veio num formato inesperado."));
    if (!lida.data.origem) return ok(null);
    return ok({
      origem: lida.data.origem,
      escritorioAntigo: lida.data.escritorio_antigo,
      dataInicioResponsabilidade: lida.data.data_inicio_responsabilidade,
      dataFimResponsabilidade: lida.data.data_fim_responsabilidade,
    });
  }
}
