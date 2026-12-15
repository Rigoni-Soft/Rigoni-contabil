import type { LocalDoCnpj } from "@/modules/fichas/domain/services/cnpj-em-uso.service";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface CnpjEmUsoRepository {
  /** Onde o CNPJ já está: num Cliente ou numa Ficha em andamento (a que se passa em `exceto` não conta). */
  onde(cnpj: string, exceto?: string): Promise<Result<LocalDoCnpj | null, AppError>>;
}
