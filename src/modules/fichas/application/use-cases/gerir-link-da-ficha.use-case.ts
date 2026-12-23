import type {
  GerirLinkDaFichaInput,
  GerirLinkDaFichaOutput,
  GerirLinkDaFichaPort,
} from "@/modules/fichas/application/ports/in/gerir-link-da-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { LinkDaFichaRepository } from "@/modules/fichas/application/ports/out/link-da-ficha.repository";
import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { notificando } from "@/modules/fichas/application/services/notificacao-da-transicao.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";
import { gerarToken, hashDoToken, tokenDaSemente } from "@/shared/kernel/token-do-link";

export class GerirLinkDaFicha implements GerirLinkDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly links: LinkDaFichaRepository,
    private readonly segredo: string,
    private readonly notificador: NotificadorPort,
  ) {}

  async execute(input: GerirLinkDaFichaInput): Promise<Result<GerirLinkDaFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "gerar_link_da_ficha")) {
      return err(new ForbiddenError("Só o Admin e o ADM cuidam do link do prospect."));
    }
    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    const autorizada = lida.value.autorizaLink(ator, input.acao);
    if (!autorizada.ok) return autorizada;

    if (input.acao === "gerar") {
      return notificando(this.notificador, input.fichaId, this.gerar(input.fichaId));
    }
    const feito = await this.links.revogar(input.fichaId);
    return feito.ok ? ok({ token: null }) : feito;
  }

  private async gerar(fichaId: string): Promise<Result<GerirLinkDaFichaOutput, AppError>> {
    const semente = gerarToken();
    const token = await tokenDaSemente(semente, this.segredo);
    const gravado = await this.links.gerar(fichaId, await hashDoToken(token), semente);
    return gravado.ok ? ok({ token }) : gravado;
  }
}
