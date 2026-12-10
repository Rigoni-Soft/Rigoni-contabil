import type { AtividadeDaTabela } from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface AtividadeRepository {
  buscarPorCnae(cnae: string): Promise<Result<AtividadeDaTabela | null, AppError>>;
}
