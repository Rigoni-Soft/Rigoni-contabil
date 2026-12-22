import type {
  ConsultaDeProvidenciasEmAbertoDto,
  ContagensDoDashboardDoSocietarioDto,
  PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface DashboardDoSocietarioRepository {
  contagens(): Promise<Result<ContagensDoDashboardDoSocietarioDto, AppError>>;
  providenciasEmAberto(
    consulta: ConsultaDeProvidenciasEmAbertoDto,
  ): Promise<Result<PaginaDeProvidenciasEmAbertoDto, AppError>>;
}
