import type {
  EnviarFichaInput,
  EnviarFichaPort,
} from "@/modules/fichas/application/ports/in/enviar-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class EnviarFicha implements EnviarFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly notificador: NotificadorPort,
  ) {}

  async execute(input: EnviarFichaInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não envia formulário."));
    }

    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const enviada = lida.value.enviar(ator);
    if (!enviada.ok) return enviada;

    const gravada = await this.fichas.enviar(input.fichaId);
    if (!gravada.ok) return gravada;

    const notificada = await this.notificador.notificar({
      tipo: "ficha_enviada",
      fichaId: input.fichaId,
    });
    if (!notificada.ok) {
      console.error("Falha ao notificar o envio da Ficha", input.fichaId, notificada.error);
    }
    return ok(undefined);
  }
}
