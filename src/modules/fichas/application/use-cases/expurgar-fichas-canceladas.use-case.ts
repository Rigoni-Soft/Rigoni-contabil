import type { ExpurgarFichasCanceladasPort } from "@/modules/fichas/application/ports/in/expurgar-fichas-canceladas.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type {
  ExpurgoDeFichasRepository,
  FichaParaExpurgoDto,
} from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

const LOTE_POR_EXECUCAO = 100;

type DesfechoDoExpurgo = "expurgada" | "ignorada" | "falhou";

export class ExpurgarFichasCanceladas implements ExpurgarFichasCanceladasPort {
  constructor(
    private readonly expurgos: ExpurgoDeFichasRepository,
    private readonly arquivos: ArquivoDaFichaStorage,
  ) {}

  async execute(): Promise<Result<{ expurgadas: number; falhas: number }, AppError>> {
    const candidatas = await this.expurgos.listarCanceladasParaExpurgo(LOTE_POR_EXECUCAO);
    if (!candidatas.ok) return candidatas;

    const desfechos: DesfechoDoExpurgo[] = [];
    for (const ficha of candidatas.value) desfechos.push(await this.expurgar(ficha));
    return ok({
      expurgadas: desfechos.filter((desfecho) => desfecho === "expurgada").length,
      falhas: desfechos.filter((desfecho) => desfecho === "falhou").length,
    });
  }

  // O banco revalida estado e prazo sob lock e só então apaga a Ficha; os arquivos saem depois.
  // Se o Storage falhar, sobram arquivos órfãos no bucket, nunca linhas apontando para caminho inexistente.
  private async expurgar(ficha: FichaParaExpurgoDto): Promise<DesfechoDoExpurgo> {
    const expurgada = await this.expurgos.expurgar(ficha.fichaId);
    if (!expurgada.ok) {
      console.error("Falha ao expurgar a Ficha cancelada", ficha.fichaId, expurgada.error);
      return "falhou";
    }
    if (!expurgada.value) return "ignorada";
    const removidos = await this.arquivos.remover(ficha.caminhos);
    if (!removidos.ok) {
      console.error(
        "Ficha expurgada com arquivos órfãos no Storage",
        ficha.fichaId,
        ficha.caminhos,
      );
    }
    return "expurgada";
  }
}
