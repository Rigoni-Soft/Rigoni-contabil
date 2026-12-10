import type { AppError } from "@/shared/errors/app.error";
import type { GrupoDaBusca } from "@/shared/kernel/busca";
import type { Result } from "@/shared/kernel/result";

export type { GrupoDaBusca };

export interface BuscarPort {
  execute(termo: string): Promise<Result<GrupoDaBusca[], AppError>>;
}
