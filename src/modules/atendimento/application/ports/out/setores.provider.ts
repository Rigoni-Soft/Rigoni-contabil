import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface SetoresProvider {
  ativos(): Promise<Result<SetorOferecido[], AppError>>;
  rotulos(): Promise<Result<Record<string, string>, AppError>>;
}
