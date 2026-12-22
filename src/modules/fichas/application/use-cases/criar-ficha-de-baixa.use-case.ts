import type {
  CriarFichaDeBaixaInput,
  CriarFichaDeBaixaOutput,
  CriarFichaDeBaixaPort,
} from "@/modules/fichas/application/ports/in/criar-ficha-de-baixa.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { LeitorDoClientePort } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class CriarFichaDeBaixa implements CriarFichaDeBaixaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly clientes: LeitorDoClientePort,
  ) {}

  async execute(input: CriarFichaDeBaixaInput): Promise<Result<CriarFichaDeBaixaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_ficha_de_baixa")) {
      return err(new ForbiddenError("Só o Admin, o ADM e o Societário abrem formulário de baixa."));
    }
    const cliente = await this.clientes.ler(input.clienteId);
    if (!cliente.ok) return cliente;
    if (!cliente.value) return err(new NotFoundError("Cliente não encontrado."));

    const id = crypto.randomUUID();
    const ficha = Ficha.builder().comId(id).comTipo("baixa").comCriadaPor(ator.id).build();
    if (!ficha.ok) return ficha;
    const criada = await this.fichas.criarDeBaixa(ficha.value, input.clienteId);
    return criada.ok ? ok({ id }) : criada;
  }
}
