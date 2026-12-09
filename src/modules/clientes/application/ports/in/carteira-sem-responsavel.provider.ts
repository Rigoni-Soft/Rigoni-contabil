import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type ClienteSemResponsavelDto = {
  clienteId: string;
  empresa: string;
  cnpj: string;
  semResponsavelDesde: string | null;
  retiradoPor: string | null;
};

export type PaginaSemResponsavelDto = {
  linhas: ClienteSemResponsavelDto[];
  pagina: number;
  totalDePaginas: number;
  total: number;
};

export interface CarteiraSemResponsavelPort {
  contar(setor: string): Promise<Result<number, AppError>>;
  listarPagina(setor: string, pagina: number): Promise<Result<PaginaSemResponsavelDto, AppError>>;
  setoresDoCliente(clienteId: string): Promise<Result<string[], AppError>>;
}
