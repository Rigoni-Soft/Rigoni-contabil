import type { MarcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type PrazoEmAbertoDto = { fichaId: string; chave: string; prazo: string };

export interface NotificacoesDasFichasRepository {
  listarFichasComEventoPendente(): Promise<Result<string[], AppError>>;
  notificarPendentes(fichaId: string): Promise<Result<boolean, AppError>>;
  listarLinksExpiradosSemNotificacao(agora: Date): Promise<Result<string[], AppError>>;
  notificarLinkExpirado(linkId: string): Promise<Result<boolean, AppError>>;
  listarPrazosEmAberto(): Promise<Result<PrazoEmAbertoDto[], AppError>>;
  notificarPrazo(
    fichaId: string,
    chave: string,
    marco: MarcoDoPrazo,
  ): Promise<Result<boolean, AppError>>;
}
