import type { DelegavelDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ListarDelegaveisDaFichaPort } from "@/modules/fichas/application/ports/in/listar-delegaveis-da-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class ListarDelegaveisDaFicha implements ListarDelegaveisDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
  ) {}

  async execute(fichaId: string): Promise<Result<DelegavelDto[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "delegar_ficha")) {
      return err(new ForbiddenError("Só o Admin delega a confirmação."));
    }
    return this.fichas.delegaveis(fichaId);
  }
}
