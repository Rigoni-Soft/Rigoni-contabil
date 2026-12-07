import type { AppError } from "@/shared/errors/app.error";
import type { ItemDaBusca } from "@/shared/kernel/busca";
import type { Result } from "@/shared/kernel/result";

export type GrupoDaBusca = { tipo: string; itens: ItemDaBusca[]; temMais: boolean };

export interface BuscarPort {
  execute(termo: string): Promise<Result<GrupoDaBusca[], AppError>>;
}
