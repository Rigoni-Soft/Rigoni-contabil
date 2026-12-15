import type {
  DelegavelDto,
  EventoDaLinhaDoTempoDto,
  FichaResumoDto,
  FiltroDeFichasDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface FichaRepository {
  criar(ficha: Ficha): Promise<Result<void, AppError>>;
  /** Abre a Ficha de alteração a partir de um Cliente, pré-preenchida e com o "antes" guardado. */
  criarDeAlteracao(ficha: Ficha, clienteId: string): Promise<Result<void, AppError>>;
  /** O Cliente mudou desde que a Ficha de alteração foi aberta? */
  alteracaoEmConflito(fichaId: string): Promise<Result<boolean, AppError>>;
  buscarPorId(id: string): Promise<Result<Ficha | null, AppError>>;
  salvarPasso(
    fichaId: string,
    passo: string,
    dados: Record<string, unknown>,
  ): Promise<Result<void, AppError>>;
  enviar(fichaId: string): Promise<Result<void, AppError>>;
  confirmar(fichaId: string): Promise<Result<void, AppError>>;
  devolver(fichaId: string, motivo: string): Promise<Result<void, AppError>>;
  delegar(fichaId: string, liderId: string): Promise<Result<void, AppError>>;
  revogarDelegacao(fichaId: string): Promise<Result<void, AppError>>;
  delegaveis(fichaId: string): Promise<Result<DelegavelDto[], AppError>>;
  listar(filtro: FiltroDeFichasDto): Promise<Result<FichaResumoDto[], AppError>>;
  linhaDoTempo(fichaId: string): Promise<Result<EventoDaLinhaDoTempoDto[], AppError>>;
}
