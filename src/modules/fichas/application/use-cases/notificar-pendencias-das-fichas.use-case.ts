import type {
  NotificarPendenciasDasFichasPort,
  PendenciasNotificadasDto,
} from "@/modules/fichas/application/ports/in/notificar-pendencias-das-fichas.provider";
import type { NotificacoesDasFichasRepository } from "@/modules/fichas/application/ports/out/notificacoes-das-fichas.repository";
import { marcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { hojeIso } from "@/shared/kernel/mes-atual";
import { ok, type Result } from "@/shared/kernel/result";

type Contagem = { notificadas: number; falhas: number };
type Pendencia = () => Promise<Result<boolean, AppError>>;

export class NotificarPendenciasDasFichas implements NotificarPendenciasDasFichasPort {
  constructor(
    private readonly notificacoes: NotificacoesDasFichasRepository,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<Result<PendenciasNotificadasDto, AppError>> {
    const agora = this.agora();
    const fichas = await this.notificacoes.listarFichasComEventoPendente();
    if (!fichas.ok) return fichas;
    const links = await this.notificacoes.listarLinksExpiradosSemNotificacao(agora);
    if (!links.ok) return links;
    const prazos = await this.notificacoes.listarPrazosEmAberto();
    if (!prazos.ok) return prazos;

    const hoje = hojeIso(agora);
    const dosEventos = await this.notificar(
      fichas.value.map((id) => () => this.notificacoes.notificarPendentes(id)),
    );
    const dosLinks = await this.notificar(
      links.value.map((id) => () => this.notificacoes.notificarLinkExpirado(id)),
    );
    const dosPrazos = await this.notificar(
      prazos.value.flatMap(({ fichaId, chave, prazo }) => {
        const marco = marcoDoPrazo(prazo, hoje);
        return marco ? [() => this.notificacoes.notificarPrazo(fichaId, chave, marco)] : [];
      }),
    );
    return ok({
      pendentes: dosEventos.notificadas,
      links: dosLinks.notificadas,
      prazos: dosPrazos.notificadas,
      falhas: dosEventos.falhas + dosLinks.falhas + dosPrazos.falhas,
    });
  }

  private async notificar(pendencias: Pendencia[]): Promise<Contagem> {
    const contagem = { notificadas: 0, falhas: 0 };
    for (const pendencia of pendencias) this.contar(contagem, await pendencia());
    return contagem;
  }

  private contar(contagem: Contagem, feito: Result<boolean, AppError>): void {
    if (!feito.ok) {
      console.error("Falha ao notificar sobre a Ficha", feito.error);
      contagem.falhas += 1;
      return;
    }
    if (feito.value) contagem.notificadas += 1;
  }
}
