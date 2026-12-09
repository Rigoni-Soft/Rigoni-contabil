import type { TrabalhoDaPessoa } from "@/modules/usuarios/application/ports/out/desativacao.provider";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type ContarTrabalhoDaPessoaInput = { usuarioId: string };

export interface ContarTrabalhoDaPessoaPort {
  execute(input: ContarTrabalhoDaPessoaInput): Promise<Result<TrabalhoDaPessoa, AppError>>;
}
