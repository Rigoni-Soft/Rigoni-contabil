import type { AtribuirAtividadeDaFichaOutput } from "@/modules/fichas/application/ports/in/atribuir-atividade-da-ficha.provider";
import type {
  RemoverAtividadeDaFichaInput,
  RemoverAtividadeDaFichaPort,
} from "@/modules/fichas/application/ports/in/remover-atividade-da-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class RemoverAtividadeDaFicha implements RemoverAtividadeDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
  ) {}

  async execute(
    input: RemoverAtividadeDaFichaInput,
  ): Promise<Result<AtribuirAtividadeDaFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não preenche formulário."));
    }
    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const alterada = lida.value.removerAtividade(ator, input.cnae.replace(/\D/g, ""));
    if (!alterada.ok) return alterada;
    const salvo = await this.fichas.salvarPasso(
      input.fichaId,
      "atividade",
      alterada.value.passos.atividade ?? {},
    );
    if (!salvo.ok) return salvo;
    return ok({ atividades: alterada.value.atividades });
  }
}
