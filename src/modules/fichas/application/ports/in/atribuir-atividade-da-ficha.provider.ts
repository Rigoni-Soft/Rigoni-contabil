import type { AtividadeDaFicha } from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type AtribuirAtividadeDaFichaInput = {
  fichaId: string;
  cnae: string;
  principal: boolean;
};

export type AtribuirAtividadeDaFichaOutput = { atividades: AtividadeDaFicha[] };

export interface AtribuirAtividadeDaFichaPort {
  execute(
    input: AtribuirAtividadeDaFichaInput,
  ): Promise<Result<AtribuirAtividadeDaFichaOutput, AppError>>;
}
