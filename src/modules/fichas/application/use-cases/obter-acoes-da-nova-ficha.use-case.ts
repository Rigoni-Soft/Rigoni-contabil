import type {
  AcoesDaNovaFicha,
  ObterAcoesDaNovaFichaPort,
} from "@/modules/fichas/application/ports/in/obter-acoes-da-nova-ficha.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ObterAcoesDaNovaFicha implements ObterAcoesDaNovaFichaPort {
  constructor(private readonly sessao: SessaoPort) {}

  async execute(): Promise<Result<AcoesDaNovaFicha, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_ficha_de_abertura")) {
      return err(new ForbiddenError("Só o Admin e o ADM criam formulário de abertura."));
    }
    const rascunho = (comOProspect: boolean) =>
      Ficha.builder()
        .restaurar({
          id: "nova",
          tipo: "abertura",
          estado: "rascunho",
          criadaPor: ator.id,
          passos: {},
          comOProspect,
        })
        .build();
    const livre = rascunho(false);
    if (!livre.ok) return livre;
    const comLink = rascunho(true);
    if (!comLink.ok) return comLink;
    return ok({ livre: livre.value.acoesPara(ator), comOProspect: comLink.value.acoesPara(ator) });
  }
}
