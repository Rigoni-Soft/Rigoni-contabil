import type { ContarNotificacoesNaoVistasPort } from "@/modules/notificacoes/application/ports/in/contar-notificacoes-nao-vistas.provider";
import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import type { SessaoPort } from "@/modules/notificacoes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, type Result } from "@/shared/kernel/result";

export class ContarNotificacoesNaoVistas implements ContarNotificacoesNaoVistasPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly notificacoes: NotificacaoRepository,
  ) {}

  async execute(): Promise<Result<number, AppError>> {
    if (!(await this.sessao.usuarioAtual())) {
      return err(new ForbiddenError("Faça login para ver as notificações."));
    }
    return this.notificacoes.contarNaoVistas();
  }
}
