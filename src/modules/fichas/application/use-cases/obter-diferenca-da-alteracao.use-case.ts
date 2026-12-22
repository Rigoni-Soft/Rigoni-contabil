import type { DiferencaDaAlteracaoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ObterDiferencaDaAlteracaoPort } from "@/modules/fichas/application/ports/in/obter-diferenca-da-alteracao.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { LeitorDoClientePort } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { diferencasDaAlteracao } from "@/modules/fichas/domain/services/diferenca-da-alteracao.service";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ObterDiferencaDaAlteracao implements ObterDiferencaDaAlteracaoPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly clientes: LeitorDoClientePort,
  ) {}

  async execute(fichaId: string): Promise<Result<DiferencaDaAlteracaoDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não vê Formulários."));
    }
    const lida = await this.fichas.buscarPorId(fichaId);
    if (!lida.ok) return lida;
    const ficha = lida.value;
    if (!ficha) return err(new NotFoundError("Formulário não encontrado."));
    if (ficha.tipo.valor !== "alteracao" || !ficha.clienteId) {
      return err(new ConflictError("Este formulário não é uma alteração de Cliente."));
    }

    const [atual, conflito] = await Promise.all([
      this.clientes.ler(ficha.clienteId),
      this.fichas.alteracaoEmConflito(fichaId),
    ]);
    if (!atual.ok) return atual;
    if (!atual.value) return err(new NotFoundError("Cliente não encontrado."));
    if (!conflito.ok) return conflito;

    return ok({
      clienteId: ficha.clienteId,
      campos: diferencasDaAlteracao(atual.value.dados, ficha.passos),
      conflito: conflito.value,
    });
  }
}
