import type {
  CursorDeNotificacao,
  NotificacaoCrua,
  NotificacaoDto,
  PaginaDeNotificacoes,
} from "@/modules/notificacoes/application/dtos/notificacao.dto";
import type { ListarNotificacoesPort } from "@/modules/notificacoes/application/ports/in/listar-notificacoes.provider";
import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import type {
  AtorDaSessaoDto,
  SessaoPort,
} from "@/modules/notificacoes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import type { FonteDeNotificacaoPort } from "@/shared/kernel/notificacoes";
import { err, ok, type Result } from "@/shared/kernel/result";

const POR_PAGINA = 30;
const TITULO_SEM_FONTE = "Notificação";

export class ListarNotificacoes implements ListarNotificacoesPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly notificacoes: NotificacaoRepository,
    private readonly fontes: readonly FonteDeNotificacaoPort[],
  ) {}

  async execute(
    cursor: CursorDeNotificacao | null,
  ): Promise<Result<PaginaDeNotificacoes, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator) return err(new ForbiddenError("Faça login para ver as notificações."));

    const lista = await this.notificacoes.listar(cursor, POR_PAGINA + 1);
    if (!lista.ok) return lista;

    const itens = lista.value.slice(0, POR_PAGINA);
    const ultimo = itens[POR_PAGINA - 1];
    const temMais = lista.value.length > POR_PAGINA;
    return ok({
      itens: itens.map((item) => this.apresentar(item, ator)),
      proximoCursor:
        temMais && ultimo
          ? { visto: ultimo.vistoEm !== null, criadoEm: ultimo.criadoEm, id: ultimo.id }
          : null,
    });
  }

  private apresentar(item: NotificacaoCrua, ator: AtorDaSessaoDto): NotificacaoDto {
    const fonte = this.fontes.find(({ tipos }) => tipos.includes(item.tipo));
    const apresentacao = fonte?.apresentar(item, ator) ?? {
      titulo: item.mensagem ?? TITULO_SEM_FONTE,
      href: "/",
    };
    return { ...item, ...apresentacao };
  }
}
