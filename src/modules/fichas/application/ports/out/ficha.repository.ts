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
  criarDeAlteracao(
    ficha: Ficha,
    clienteId: string,
    reativar?: boolean,
  ): Promise<Result<void, AppError>>;
  cancelar(fichaId: string, motivo: string): Promise<Result<void, AppError>>;
  pedirCancelamento(fichaId: string, justificativa: string): Promise<Result<void, AppError>>;
  decidirCancelamento(
    fichaId: string,
    anuir: boolean,
    motivo: string | null,
  ): Promise<Result<void, AppError>>;
  criarDeBaixa(ficha: Ficha, clienteId: string): Promise<Result<void, AppError>>;
  alteracaoEmConflito(fichaId: string): Promise<Result<boolean, AppError>>;
  buscarPorId(id: string): Promise<Result<Ficha | null, AppError>>;
  salvarPasso(
    fichaId: string,
    passo: string,
    dados: Record<string, unknown>,
  ): Promise<Result<void, AppError>>;
  enviar(fichaId: string): Promise<Result<void, AppError>>;
  confirmar(fichaId: string): Promise<Result<void, AppError>>;
  verificar(fichaId: string): Promise<Result<void, AppError>>;
  devolver(fichaId: string, motivo: string): Promise<Result<void, AppError>>;
  delegar(fichaId: string, liderId: string): Promise<Result<void, AppError>>;
  revogarDelegacao(fichaId: string): Promise<Result<void, AppError>>;
  delegaveis(fichaId: string): Promise<Result<DelegavelDto[], AppError>>;
  listar(filtro: FiltroDeFichasDto): Promise<Result<FichaResumoDto[], AppError>>;
  linhaDoTempo(fichaId: string): Promise<Result<EventoDaLinhaDoTempoDto[], AppError>>;
}
