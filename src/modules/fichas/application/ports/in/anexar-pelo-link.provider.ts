import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type AnexarPeloLinkInput = {
  token: string;
  categoria: string;
  socioRef?: string;
  rotulo?: string;
  arquivo: File;
};

export interface AnexarPeloLinkPort {
  execute(input: AnexarPeloLinkInput): Promise<Result<void, AppError>>;
}
