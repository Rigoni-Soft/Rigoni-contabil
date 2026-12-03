import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type SetorDoAdmDto = {
  slug: string;
  nome: string;
  ativo: boolean;
  recepcao: boolean;
  lider: string | null;
  pessoasAtivas: number;
};

export interface ListarSetoresDoAdmPort {
  execute(): Promise<Result<SetorDoAdmDto[], AppError>>;
}
