import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  RegistroDaRodadaPort,
  TarefaDaRodada,
} from "@/modules/atendimento/application/ports/out/registro-da-rodada.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { lerTodasAsPaginas, TAMANHO_DA_PAGINA } from "@/shared/kernel/paginacao-por-cursor";
import { err, ok, type Result } from "@/shared/kernel/result";

const TABELA = "lembretes_atendidos";
const VIOLACAO_DE_UNICIDADE = "23505";

const linhasSchema = z.array(z.object({ cliente_id: z.string() }));

export class SupabaseRegistroDaRodadaGateway implements RegistroDaRodadaPort {
  constructor(private readonly supabaseAdmin: SupabaseClient) {}

  async atendidos(dia: string, tarefa: TarefaDaRodada): Promise<Result<Set<string>, AppError>> {
    const linhas = await lerTodasAsPaginas(
      async (apos) => {
        const consulta = this.supabaseAdmin
          .from(TABELA)
          .select("cliente_id")
          .eq("dia", dia)
          .eq("tarefa", tarefa)
          .order("cliente_id")
          .limit(TAMANHO_DA_PAGINA);
        const { data, error } = await (apos ? consulta.gt("cliente_id", apos) : consulta);
        const lidas = linhasSchema.safeParse(data);
        return error || !lidas.success ? null : lidas.data;
      },
      (linha) => linha.cliente_id,
    );
    if (!linhas) return err(new ServicoExternoError("Falha ao ler o andamento da rodada."));
    return ok(new Set(linhas.map((linha) => linha.cliente_id)));
  }

  async reivindicar(
    dia: string,
    clienteId: string,
    tarefa: TarefaDaRodada,
  ): Promise<Result<boolean, AppError>> {
    const { error } = await this.supabaseAdmin
      .from(TABELA)
      .insert({ dia, cliente_id: clienteId, tarefa });
    if (!error) return ok(true);
    if (error.code === VIOLACAO_DE_UNICIDADE) return ok(false);
    return err(new ServicoExternoError("Falha ao registrar o andamento da rodada."));
  }
}
