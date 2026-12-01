import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

type SetorAtivoDto = { slug: string; nome: string; recepcao: boolean };

export type SetoresListadosDto = {
  rotulos: Record<string, string>;
  ativos: SetorAtivoDto[];
  recepcao: string | null;
};

export interface ListarSetoresPort {
  execute(): Promise<Result<SetoresListadosDto, AppError>>;
}
