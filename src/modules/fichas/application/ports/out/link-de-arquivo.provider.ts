import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface LinkDeArquivoPort {
  /** Endereço assinado e de curta duração para ler o arquivo. */
  link(caminho: string, segundos: number): Promise<Result<string, AppError>>;
}
