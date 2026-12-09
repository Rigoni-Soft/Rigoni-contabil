import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type LinhaSemResponsavelRow = {
  clienteId: string;
  empresa: string;
  cnpj: string;
  semResponsavelDesde: string | null;
  retiradoPorId: string | null;
};

export interface CarteiraSemResponsavelQueryPort {
  contar(setor: string): Promise<Result<number, AppError>>;
  listarPagina(
    setor: string,
    pagina: number,
    tamanho: number,
  ): Promise<Result<LinhaSemResponsavelRow[], AppError>>;
  setoresDoCliente(clienteId: string): Promise<Result<string[], AppError>>;
}

export interface NomesDeAtoresPort {
  execute(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>>;
}
