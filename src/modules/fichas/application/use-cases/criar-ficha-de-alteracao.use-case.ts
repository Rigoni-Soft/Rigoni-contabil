import type {
  CriarFichaDeAlteracaoInput,
  CriarFichaDeAlteracaoOutput,
  CriarFichaDeAlteracaoPort,
} from "@/modules/fichas/application/ports/in/criar-ficha-de-alteracao.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { LeitorDoClientePort } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class CriarFichaDeAlteracao implements CriarFichaDeAlteracaoPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly clientes: LeitorDoClientePort,
  ) {}

  async execute(
    input: CriarFichaDeAlteracaoInput,
  ): Promise<Result<CriarFichaDeAlteracaoOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_ficha_de_alteracao")) {
      return err(
        new ForbiddenError("Só o Admin, o ADM e o Societário abrem formulário de alteração."),
      );
    }
    const cliente = await this.clientes.ler(input.clienteId);
    if (!cliente.ok) return cliente;
    if (!cliente.value) return err(new NotFoundError("Cliente não encontrado."));

    const id = crypto.randomUUID();
    const ficha = Ficha.builder().comId(id).comTipo("alteracao").comCriadaPor(ator.id).build();
    if (!ficha.ok) return ficha;
    const criada = await this.fichas.criarDeAlteracao(
      ficha.value,
      input.clienteId,
      input.reativar === true,
    );
    return criada.ok ? ok({ id }) : criada;
  }
}
