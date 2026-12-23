import type {
  TransitarFichaInput,
  TransitarFichaPort,
} from "@/modules/fichas/application/ports/in/transitar-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { notificando } from "@/modules/fichas/application/services/notificacao-da-transicao.service";
import type { AtorDaFicha, Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class TransitarFicha implements TransitarFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly notificador: NotificadorPort,
  ) {}

  async execute(input: TransitarFichaInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não vê Formulários."));
    }
    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    return this.aplicar(lida.value, ator, input);
  }

  private async aplicar(
    ficha: Ficha,
    ator: AtorDaFicha,
    input: TransitarFichaInput,
  ): Promise<Result<void, AppError>> {
    if (input.acao === "delegar") return this.delegar(ficha, ator, input.liderId);
    if (input.acao === "devolver") {
      const devolvida = ficha.devolver(ator, input.motivo);
      return devolvida.ok
        ? this.avisar(ficha.id, this.fichas.devolver(ficha.id, input.motivo.trim()))
        : devolvida;
    }
    if (input.acao === "confirmar") {
      const confirmada = ficha.confirmar(ator);
      return confirmada.ok ? this.avisar(ficha.id, this.fichas.confirmar(ficha.id)) : confirmada;
    }
    if (input.acao === "verificar") {
      const verificada = ficha.verificar(ator);
      return verificada.ok ? this.fichas.verificar(ficha.id) : verificada;
    }
    if (input.acao === "cancelar") return this.cancelar(ficha, ator, input.motivo);
    if (input.acao === "pedir_cancelamento") {
      const pedida = ficha.pedirCancelamento(ator, input.justificativa);
      return pedida.ok
        ? this.avisar(ficha.id, this.fichas.pedirCancelamento(ficha.id, input.justificativa.trim()))
        : pedida;
    }
    if (input.acao === "anuir_cancelamento") {
      const anuida = ficha.anuirCancelamento(ator);
      return anuida.ok
        ? this.avisar(ficha.id, this.fichas.decidirCancelamento(ficha.id, true, null))
        : anuida;
    }
    if (input.acao === "negar_cancelamento") {
      const negada = ficha.negarCancelamento(ator, input.motivo);
      return negada.ok
        ? this.avisar(
            ficha.id,
            this.fichas.decidirCancelamento(ficha.id, false, input.motivo.trim()),
          )
        : negada;
    }
    const revogada = ficha.revogarDelegacao(ator);
    return revogada.ok ? this.fichas.revogarDelegacao(ficha.id) : revogada;
  }

  private avisar(fichaId: string, transicao: Promise<Result<void, AppError>>) {
    return notificando(this.notificador, fichaId, transicao);
  }

  private async cancelar(
    ficha: Ficha,
    ator: AtorDaFicha,
    motivo: string,
  ): Promise<Result<void, AppError>> {
    const cancelada = ficha.cancelar(ator, motivo);
    return cancelada.ok ? this.fichas.cancelar(ficha.id, motivo.trim()) : cancelada;
  }

  private async delegar(
    ficha: Ficha,
    ator: AtorDaFicha,
    liderId: string,
  ): Promise<Result<void, AppError>> {
    const lideres = await this.fichas.delegaveis(ficha.id);
    if (!lideres.ok) return lideres;
    const lider = lideres.value.find((item) => item.id === liderId);
    if (!lider) return err(new ValidationError("Essa pessoa não pode confirmar este formulário."));
    const delegada = ficha.delegar(ator, { ...lider, papel: "lider_setor" });
    return delegada.ok ? this.fichas.delegar(ficha.id, liderId) : delegada;
  }
}
