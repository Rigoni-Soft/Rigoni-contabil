import type { AcoesNaFicha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ObterAcoesDaNovaFichaPort {
  execute(): Promise<Result<AcoesNaFicha, AppError>>;
}
