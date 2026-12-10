import type {
  CursorDeNotificacao,
  NotificacaoCrua,
} from "@/modules/notificacoes/application/dtos/notificacao.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface NotificacaoRepository {
  listar(
    cursor: CursorDeNotificacao | null,
    limite: number,
  ): Promise<Result<NotificacaoCrua[], AppError>>;
  contarNaoVistas(): Promise<Result<number, AppError>>;
  marcarVista(notificacaoId: string): Promise<Result<void, AppError>>;
}
