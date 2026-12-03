import type { AcaoSobrePessoaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type ListarAcoesSobrePessoaInput = { usuarioId: string };

export type ListarAcoesSobrePessoaOutput = AcaoSobrePessoaDto[];

export interface ListarAcoesSobrePessoaPort {
  execute(
    input: ListarAcoesSobrePessoaInput,
  ): Promise<Result<ListarAcoesSobrePessoaOutput, AppError>>;
}
