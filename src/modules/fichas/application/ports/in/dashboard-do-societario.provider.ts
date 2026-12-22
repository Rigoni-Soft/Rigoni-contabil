import type {
  ConsultaDeProvidenciasEmAbertoDto,
  ContagensDoDashboardDoSocietarioDto,
  PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ObterContagensDoDashboardDoSocietarioPort {
  execute(): Promise<Result<ContagensDoDashboardDoSocietarioDto, AppError>>;
}

export interface ListarProvidenciasEmAbertoPort {
  execute(
    consulta: Partial<ConsultaDeProvidenciasEmAbertoDto>,
  ): Promise<Result<PaginaDeProvidenciasEmAbertoDto, AppError>>;
}
