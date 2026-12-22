import type { ExpurgarFichasCanceladasPort } from "@/modules/fichas/application/ports/in/expurgar-fichas-canceladas.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type {
  ExpurgoDeFichasRepository,
  FichaParaExpurgoDto,
} from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

const LOTE_POR_EXECUCAO = 100;

/**
 * Apaga a Ficha cancelada há mais de 90 dias com os arquivos dela. Os arquivos saem primeiro: se o
 * Storage falhar, a Ficha fica para a próxima rodada (nunca sobra arquivo sem Ficha para apontar).
 */
export class ExpurgarFichasCanceladas implements ExpurgarFichasCanceladasPort {
  constructor(
    private readonly expurgos: ExpurgoDeFichasRepository,
    private readonly arquivos: ArquivoDaFichaStorage,
  ) {}

  async execute(): Promise<Result<{ expurgadas: number; falhas: number }, AppError>> {
    const candidatas = await this.expurgos.listarCanceladasParaExpurgo(LOTE_POR_EXECUCAO);
    if (!candidatas.ok) return candidatas;

    const desfechos: string[] = [];
    for (const ficha of candidatas.value) desfechos.push(await this.expurgar(ficha));
    return ok({
      expurgadas: desfechos.filter((desfecho) => desfecho === "expurgada").length,
      falhas: desfechos.filter((desfecho) => desfecho === "falhou").length,
    });
  }

  private async expurgar(ficha: FichaParaExpurgoDto): Promise<"expurgada" | "ignorada" | "falhou"> {
    const removidos = await this.arquivos.remover(ficha.caminhos);
    const expurgada = removidos.ok ? await this.expurgos.expurgar(ficha.fichaId) : removidos;
    if (!expurgada.ok) {
      console.error("Falha ao expurgar a Ficha cancelada", ficha.fichaId, expurgada.error);
      return "falhou";
    }
    return expurgada.value ? "expurgada" : "ignorada";
  }
}
