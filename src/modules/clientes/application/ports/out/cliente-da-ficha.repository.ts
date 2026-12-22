import type { DadosDoClienteDaFicha } from "@/modules/clientes/application/dtos/dados-do-cliente-da-ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type OrigemDoClienteDto = {
  fichaId: string;
  atorId: string;
  passosLidos: Record<string, unknown>;
};

export interface ClienteDaFichaRepository {
  gravar(
    id: string,
    dados: DadosDoClienteDaFicha,
    origem: OrigemDoClienteDto,
  ): Promise<Result<void, AppError>>;
  alterar(
    dados: DadosDoClienteDaFicha,
    origem: OrigemDoClienteDto,
  ): Promise<Result<void, AppError>>;
  baixar(cnpj: string, origem: OrigemDoClienteDto): Promise<Result<void, AppError>>;
}
