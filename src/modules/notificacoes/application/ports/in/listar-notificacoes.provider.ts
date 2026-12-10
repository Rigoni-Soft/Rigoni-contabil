import type {
  CursorDeNotificacao,
  PaginaDeNotificacoes,
} from "@/modules/notificacoes/application/dtos/notificacao.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarNotificacoesPort {
  execute(cursor: CursorDeNotificacao | null): Promise<Result<PaginaDeNotificacoes, AppError>>;
}
