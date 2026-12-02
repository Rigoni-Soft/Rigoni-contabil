import type { AcaoSobrePessoaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarAcoesSobrePessoaPort {
  execute(input: { usuarioId: string }): Promise<Result<AcaoSobrePessoaDto[], AppError>>;
}
