import type { MarcarNotificacaoVistaPort } from "@/modules/notificacoes/application/ports/in/marcar-notificacao-vista.provider";
import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import type { SessaoPort } from "@/modules/notificacoes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, type Result } from "@/shared/kernel/result";

export class MarcarNotificacaoVista implements MarcarNotificacaoVistaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly notificacoes: NotificacaoRepository,
  ) {}

  async execute(notificacaoId: string): Promise<Result<void, AppError>> {
    if (!(await this.sessao.usuarioAtual())) {
      return err(new ForbiddenError("Faça login para marcar a notificação."));
    }
    return this.notificacoes.marcarVista(notificacaoId);
  }
}
