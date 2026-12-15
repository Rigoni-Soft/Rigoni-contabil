import { z } from "zod";

import type {
  AutorizacaoDto,
  GuiaDasDto,
  GuiaParcelamentoDto,
  ObrigacoesFiscaisPort,
  PedidoDas,
  PedidoGuiasParcelamento,
} from "@/modules/clientes/application/ports/out/obrigacoes-fiscais.provider";
import type { AppError } from "@/shared/errors/app.error";
import { CODIGOS_DE_RECUSA_FISCAL, RecusaFiscalError } from "@/shared/errors/recusa-fiscal.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const TIMEOUT_MS = 10_000;

const documento = { nomeArquivo: z.string(), pdfBase64: z.string() };
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const dasSchema = z.object({
  ...documento,
  competencia: z.string().regex(/^\d{4}-\d{2}$/),
  valorCentavos: z.number().int(),
  multaCentavos: z.number().int().optional(),
  jurosCentavos: z.number().int().optional(),
  vencimento: dataIso,
});
const recusaSchema = z.object({ recusa: z.enum(CODIGOS_DE_RECUSA_FISCAL) });
const parcelamentoSchema = z.object({
  ...documento,
  parcela: z.string().regex(/^\d{6}$/),
  valorCentavos: z.number().int().optional(),
  vencimento: dataIso.optional(),
});
const parcelamentosSchema = z.object({ guias: z.array(parcelamentoSchema) });
const autorizacaoSchema = z.discriminatedUnion("vigente", [
  z.object({ vigente: z.literal(true), dataExpiracao: dataIso }),
  z.object({ vigente: z.literal(false) }),
]);

export class ObrigacoesFiscaisHttpGateway implements ObrigacoesFiscaisPort {
  constructor(
    private readonly baseUrl: string,
    private readonly http: typeof fetch = fetch,
  ) {}

  buscarDas(cnpj: string, pedido?: PedidoDas): Promise<Result<GuiaDasDto, AppError>> {
    const consulta = pedido
      ? `?${new URLSearchParams({
          regime: pedido.regime,
          ...(pedido.periodo ? { periodo: pedido.periodo } : {}),
        })}`
      : "";
    return this.obter(cnpj, `das${consulta}`, dasSchema);
  }

  async buscarGuiasParcelamento(
    cnpj: string,
    { ignorar }: PedidoGuiasParcelamento,
  ): Promise<Result<GuiaParcelamentoDto[], AppError>> {
    const consulta = ignorar.length > 0 ? `?ignorar=${ignorar.join(",")}` : "";
    const r = await this.obter(cnpj, `parcelamentos${consulta}`, parcelamentosSchema);
    return r.ok ? ok(r.value.guias) : r;
  }

  consultarAutorizacao(cnpj: string): Promise<Result<AutorizacaoDto, AppError>> {
    return this.obter(cnpj, "autorizacao", autorizacaoSchema);
  }

  private async obter<S extends z.ZodType>(
    cnpj: string,
    recurso: string,
    schema: S,
  ): Promise<Result<z.infer<S>, AppError>> {
    try {
      const resposta = await this.http(`${this.baseUrl}/clientes/${cnpj}/${recurso}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (resposta.status === 422) {
        const recusada = recusaSchema.safeParse(await resposta.json().catch(() => null));
        if (recusada.success) return err(new RecusaFiscalError(recusada.data.recusa));
      }
      if (!resposta.ok) {
        return err(new ServicoExternoError(`Serviço fiscal respondeu ${resposta.status}.`));
      }
      const dados = schema.safeParse(await resposta.json());
      if (!dados.success) {
        return err(new ServicoExternoError("Serviço fiscal respondeu fora do contrato."));
      }
      return ok(dados.data);
    } catch {
      return err(new ServicoExternoError("Serviço fiscal indisponível."));
    }
  }
}
