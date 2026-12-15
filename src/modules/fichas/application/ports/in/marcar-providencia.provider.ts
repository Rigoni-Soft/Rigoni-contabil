import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type MarcaDaProvidenciaInput = {
  chave: string;
  estado: string;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  setorDoAcesso: string | null;
};

export type MarcarProvidenciaDaFichaInput = MarcaDaProvidenciaInput & { fichaId: string };
export type MarcarProvidenciaDoClienteInput = MarcaDaProvidenciaInput & { clienteId: string };

export interface MarcarProvidenciaDaFichaPort {
  execute(input: MarcarProvidenciaDaFichaInput): Promise<Result<void, AppError>>;
}

export interface MarcarProvidenciaDoClientePort {
  execute(input: MarcarProvidenciaDoClienteInput): Promise<Result<void, AppError>>;
}
