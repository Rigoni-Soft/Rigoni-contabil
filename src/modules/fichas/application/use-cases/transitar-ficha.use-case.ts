import type {
  TransitarFichaInput,
  TransitarFichaPort,
} from "@/modules/fichas/application/ports/in/transitar-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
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
      return devolvida.ok ? this.fichas.devolver(ficha.id, input.motivo.trim()) : devolvida;
    }
    if (input.acao === "confirmar") {
      const confirmada = ficha.confirmar(ator);
      return confirmada.ok ? this.fichas.confirmar(ficha.id) : confirmada;
    }
    if (input.acao === "verificar") {
      const verificada = ficha.verificar(ator);
      return verificada.ok ? this.fichas.verificar(ficha.id) : verificada;
    }
    const revogada = ficha.revogarDelegacao(ator);
    return revogada.ok ? this.fichas.revogarDelegacao(ficha.id) : revogada;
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
