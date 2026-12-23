import type {
  AvisarPendenciasDasFichasPort,
  PendenciasAvisadasDto,
} from "@/modules/fichas/application/ports/in/avisar-pendencias-das-fichas.provider";
import type { AvisosDasFichasRepository } from "@/modules/fichas/application/ports/out/avisos-das-fichas.repository";
import { marcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { hojeIso } from "@/shared/kernel/mes-atual";
import { ok, type Result } from "@/shared/kernel/result";

type Contagem = { avisados: number; falhas: number };
type Aviso = () => Promise<Result<boolean, AppError>>;

export class AvisarPendenciasDasFichas implements AvisarPendenciasDasFichasPort {
  constructor(
    private readonly avisos: AvisosDasFichasRepository,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<Result<PendenciasAvisadasDto, AppError>> {
    const agora = this.agora();
    const links = await this.avisos.listarLinksExpiradosSemAviso(agora);
    if (!links.ok) return links;
    const prazos = await this.avisos.listarPrazosEmAberto();
    if (!prazos.ok) return prazos;

    const hoje = hojeIso(agora);
    const dosLinks = await this.avisar(
      links.value.map((id) => () => this.avisos.avisarLinkExpirado(id)),
    );
    const dosPrazos = await this.avisar(
      prazos.value.flatMap(({ fichaId, chave, prazo }) => {
        const marco = marcoDoPrazo(prazo, hoje);
        return marco ? [() => this.avisos.avisarPrazo(fichaId, chave, marco)] : [];
      }),
    );
    return ok({
      links: dosLinks.avisados,
      prazos: dosPrazos.avisados,
      falhas: dosLinks.falhas + dosPrazos.falhas,
    });
  }

  private async avisar(avisos: Aviso[]): Promise<Contagem> {
    const contagem = { avisados: 0, falhas: 0 };
    for (const aviso of avisos) this.contar(contagem, await aviso());
    return contagem;
  }

  private contar(contagem: Contagem, feito: Result<boolean, AppError>): void {
    if (!feito.ok) {
      console.error("Falha no aviso da Ficha", feito.error);
      contagem.falhas += 1;
      return;
    }
    if (feito.value) contagem.avisados += 1;
  }
}
