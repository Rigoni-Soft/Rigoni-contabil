import type { AtividadeSugeridaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface BuscarAtividadeDoProspectPort {
  execute(input: {
    token: string;
    termo: string;
  }): Promise<Result<AtividadeSugeridaDto[], AppError>>;
}
