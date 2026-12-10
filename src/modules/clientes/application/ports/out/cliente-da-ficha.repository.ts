import type { DadosDoClienteDaFicha } from "@/modules/clientes/application/dtos/dados-do-cliente-da-ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ClienteDaFichaRepository {
  gravar(id: string, dados: DadosDoClienteDaFicha): Promise<Result<void, AppError>>;
}
