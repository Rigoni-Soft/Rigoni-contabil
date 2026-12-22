import type { ExpurgarFichasCanceladasPort } from "@/modules/fichas/application/ports/in/expurgar-fichas-canceladas.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { ExpurgoDeFichasRepository } from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

const LOTE_POR_EXECUCAO = 100;

export class ExpurgarFichasCanceladas implements ExpurgarFichasCanceladasPort {
  constructor(
    private readonly expurgos: ExpurgoDeFichasRepository,
    private readonly arquivos: ArquivoDaFichaStorage,
  ) {}

  async execute(): Promise<Result<{ expurgadas: number; falhas: number }, AppError>> {
    const candidatas = await this.expurgos.listarCanceladasParaExpurgo(LOTE_POR_EXECUCAO);
    if (!candidatas.ok) return candidatas;

    let expurgadas = 0;
    let falhas = 0;
    for (const fichaId of candidatas.value) {
      const desfecho = await this.expurgarNoBanco(fichaId);
      if (desfecho === "expurgada") expurgadas++;
      if (desfecho === "falhou") falhas++;
    }

    const pendentes = await this.expurgos.listarComArquivosAApagar(LOTE_POR_EXECUCAO);
    if (!pendentes.ok) return pendentes;
    for (const fichaId of pendentes.value) {
      if (!(await this.apagarArquivos(fichaId))) falhas++;
    }
    return ok({ expurgadas, falhas });
  }

  private async expurgarNoBanco(fichaId: string): Promise<"expurgada" | "ignorada" | "falhou"> {
    const expurgada = await this.expurgos.expurgar(fichaId);
    if (!expurgada.ok) {
      console.error("Falha ao expurgar a Ficha cancelada", fichaId, expurgada.error);
      return "falhou";
    }
    return expurgada.value ? "expurgada" : "ignorada";
  }

  private async apagarArquivos(fichaId: string): Promise<boolean> {
    const removidos = await this.arquivos.removerTodosDaFicha(fichaId);
    if (!removidos.ok) {
      console.error("Arquivos da Ficha expurgada seguem no Storage", fichaId, removidos.error);
      return false;
    }
    const concluida = await this.expurgos.concluirArquivosApagados(fichaId);
    if (!concluida.ok) {
      console.error("Não foi possível concluir a limpeza dos arquivos", fichaId, concluida.error);
      return false;
    }
    return true;
  }
}
