import type { ObterAcoesDaNovaFichaPort } from "@/modules/fichas/application/ports/in/obter-acoes-da-nova-ficha.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha, type AcoesNaFicha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ObterAcoesDaNovaFicha implements ObterAcoesDaNovaFichaPort {
  constructor(private readonly sessao: SessaoPort) {}

  async execute(): Promise<Result<AcoesNaFicha, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_ficha_de_abertura")) {
      return err(new ForbiddenError("Só o Admin e o ADM criam Ficha de abertura."));
    }
    const rascunho = Ficha.builder()
      .comId("nova")
      .comTipo("abertura")
      .comCriadaPor(ator.id)
      .build();
    return rascunho.ok ? ok(rascunho.value.acoesPara(ator)) : rascunho;
  }
}
