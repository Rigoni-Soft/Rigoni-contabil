import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface LinkDeArquivoPort {
  link(caminho: string, segundos: number): Promise<Result<string, AppError>>;
}
