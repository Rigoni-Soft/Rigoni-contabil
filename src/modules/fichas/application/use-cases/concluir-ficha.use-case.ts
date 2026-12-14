import type {
  ConcluirFichaInput,
  ConcluirFichaOutput,
  ConcluirFichaPort,
} from "@/modules/fichas/application/ports/in/concluir-ficha.provider";
import type { AplicadorDeFichaNoClientePort } from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { cnpjValido, normalizarCnpj } from "@/shared/kernel/cnpj";
import { err, type Result } from "@/shared/kernel/result";

export class ConcluirFicha implements ConcluirFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly aplicador: AplicadorDeFichaNoClientePort,
  ) {}

  async execute(input: ConcluirFichaInput): Promise<Result<ConcluirFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "concluir_ficha")) {
      return err(new ForbiddenError("Só o Societário conclui o formulário."));
    }
    if (!cnpjValido(input.cnpj)) {
      return err(new ValidationError("Informe um CNPJ válido.", { cnpj: ["CNPJ inválido."] }));
    }
    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const concluida = lida.value.concluir(ator);
    if (!concluida.ok) return concluida;
    return this.aplicador.aplicar({
      fichaId: input.fichaId,
      tipo: concluida.value.tipo.valor,
      cnpj: normalizarCnpj(input.cnpj),
      atorId: ator.id,
    });
  }
}
