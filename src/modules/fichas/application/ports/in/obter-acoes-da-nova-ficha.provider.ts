import type { AcoesNaFicha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type AcoesDaNovaFicha = { livre: AcoesNaFicha; comOProspect: AcoesNaFicha };

export interface ObterAcoesDaNovaFichaPort {
  execute(): Promise<Result<AcoesDaNovaFicha, AppError>>;
}
