import type { MarcaDeProvidencia } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type MarcaDaProvidenciaInput = MarcaDeProvidencia & { chave: string };

export type MarcarProvidenciaDaFichaInput = MarcaDaProvidenciaInput & { fichaId: string };
export type MarcarProvidenciaDoClienteInput = MarcaDaProvidenciaInput & { clienteId: string };

export interface MarcarProvidenciaDaFichaPort {
  execute(input: MarcarProvidenciaDaFichaInput): Promise<Result<void, AppError>>;
}

export interface MarcarProvidenciaDoClientePort {
  execute(input: MarcarProvidenciaDoClienteInput): Promise<Result<void, AppError>>;
}
