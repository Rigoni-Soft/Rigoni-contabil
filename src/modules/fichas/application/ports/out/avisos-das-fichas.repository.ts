import type { MarcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type { MarcoDoPrazo };

export type PrazoEmAbertoDto = { fichaId: string; chave: string; prazo: string };

export interface AvisosDasFichasRepository {
  listarLinksExpiradosSemAviso(agora: Date): Promise<Result<string[], AppError>>;
  avisarLinkExpirado(linkId: string): Promise<Result<boolean, AppError>>;
  listarPrazosEmAberto(): Promise<Result<PrazoEmAbertoDto[], AppError>>;
  avisarPrazo(
    fichaId: string,
    chave: string,
    marco: MarcoDoPrazo,
  ): Promise<Result<boolean, AppError>>;
}
