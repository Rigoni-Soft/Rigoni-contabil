import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ObterLinkDaFichaPort } from "@/modules/fichas/application/ports/in/obter-link-da-ficha.provider";
import type {
  LinkDaFichaRepository,
  LinkGravadoDto,
} from "@/modules/fichas/application/ports/out/link-da-ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { estadoDoLink } from "@/modules/fichas/domain/services/estado-do-link.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";
import { hashDoToken, tokenDaSemente } from "@/shared/kernel/token-do-link";

export class ObterLinkDaFicha implements ObterLinkDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly links: LinkDaFichaRepository,
    private readonly segredo: string,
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
    const estado = estadoDoLink(lido.value, this.agora());
    return ok({
      estado,
      geradoPorNome,
      geradoEm,
      expiraEm,
      token: estado === "ativo" ? await this.tokenDe(lido.value) : null,
    });
  }

  private async tokenDe({ semente, tokenHash }: LinkGravadoDto): Promise<string | null> {
    if (!semente) return null;
    const token = await tokenDaSemente(semente, this.segredo);
    return (await hashDoToken(token)) === tokenHash ? token : null;
  }
}
