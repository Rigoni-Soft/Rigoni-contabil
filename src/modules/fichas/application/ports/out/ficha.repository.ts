import type {
  EventoDaLinhaDoTempoDto,
  FichaResumoDto,
  FiltroDeFichasDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface FichaRepository {
  criar(ficha: Ficha): Promise<Result<void, AppError>>;
  buscarPorId(id: string): Promise<Result<Ficha | null, AppError>>;
  salvarPasso(
    fichaId: string,
    passo: string,
    dados: Record<string, unknown>,
  ): Promise<Result<void, AppError>>;
  enviar(fichaId: string): Promise<Result<void, AppError>>;
  listar(filtro: FiltroDeFichasDto): Promise<Result<FichaResumoDto[], AppError>>;
  linhaDoTempo(fichaId: string): Promise<Result<EventoDaLinhaDoTempoDto[], AppError>>;
}
