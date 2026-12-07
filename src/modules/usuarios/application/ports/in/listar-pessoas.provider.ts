import type { PessoaListadaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type SituacaoDaPessoa = "ativo" | "desativado";

export type ListarPessoasInput = {
  setor?: string;
  situacao?: SituacaoDaPessoa;
  termo?: string;
};

export interface ListarPessoasPort {
  execute(filtro: ListarPessoasInput): Promise<Result<PessoaListadaDto[], AppError>>;
}
