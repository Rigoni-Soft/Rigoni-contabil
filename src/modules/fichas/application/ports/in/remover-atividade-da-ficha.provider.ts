import type { AtribuirAtividadeDaFichaOutput } from "@/modules/fichas/application/ports/in/atribuir-atividade-da-ficha.provider";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type RemoverAtividadeDaFichaInput = { fichaId: string; cnae: string };

export interface RemoverAtividadeDaFichaPort {
  execute(
    input: RemoverAtividadeDaFichaInput,
  ): Promise<Result<AtribuirAtividadeDaFichaOutput, AppError>>;
}
