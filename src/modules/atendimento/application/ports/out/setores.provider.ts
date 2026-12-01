import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type SetoresListados = {
  ativos: SetorOferecido[];
  rotulos: Record<string, string>;
  recepcao: string | null;
};

export interface SetoresProvider {
  listar(): Promise<Result<SetoresListados, AppError>>;
}
