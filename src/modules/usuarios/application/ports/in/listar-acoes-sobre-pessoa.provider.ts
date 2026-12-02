import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type AcaoSobrePessoaDto = "promover" | "rebaixar" | "desativar" | "reativar" | "mover";

export interface ListarAcoesSobrePessoaPort {
  execute(input: { usuarioId: string }): Promise<Result<AcaoSobrePessoaDto[], AppError>>;
}
