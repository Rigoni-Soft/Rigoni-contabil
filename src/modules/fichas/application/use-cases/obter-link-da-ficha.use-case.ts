import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ObterLinkDaFichaPort } from "@/modules/fichas/application/ports/in/obter-link-da-ficha.provider";
import type { LinkDaFichaRepository } from "@/modules/fichas/application/ports/out/link-da-ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { estadoDoLink } from "@/modules/fichas/domain/value-objects/estado-do-link.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ObterLinkDaFicha implements ObterLinkDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly links: LinkDaFichaRepository,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async execute(fichaId: string): Promise<Result<LinkDaFichaDto | null, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "gerar_link_da_ficha")) {
      return err(new ForbiddenError("Só o Admin e o ADM cuidam do link do prospect."));
    }
    const lido = await this.links.buscar(fichaId);
    if (!lido.ok || !lido.value) return lido.ok ? ok(null) : lido;
    const { geradoPorNome, geradoEm, expiraEm } = lido.value;
    return ok({
      estado: estadoDoLink(lido.value, this.agora()),
      geradoPorNome,
      geradoEm,
      expiraEm,
    });
  }
}
