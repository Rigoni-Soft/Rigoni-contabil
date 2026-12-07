import type {
  EditarDadosDoClienteInput,
  EditarDadosDoClientePort,
} from "@/modules/clientes/application/ports/in/editar-dados-do-cliente.provider";
import type { DadosDoClienteRepository } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { Cliente } from "@/modules/clientes/domain/entities/cliente.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class EditarDadosDoCliente implements EditarDadosDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly dados: DadosDoClienteRepository,
  ) {}

  async execute(input: EditarDadosDoClienteInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "editar_dados_do_cliente")) {
      return err(new ForbiddenError("Só o Admin e o ADM editam os dados do Cliente."));
    }

    const atual = await this.dados.buscar(input.clienteId);
    if (!atual.ok) return atual;
    if (!atual.value) return err(new NotFoundError("Cliente não encontrado."));

    const construido = Cliente.builder()
      .restaurar({
        id: atual.value.id,
        empresa: input.empresa.trim(),
        cnpj: input.cnpj,
        regime: atual.value.regime,
        email: input.email,
        contratoSocialCaminho: null,
        alteracoesContratuais: [],
      })
      .build();
    if (!construido.ok) return construido;

    const { empresa, cnpj, email } = construido.value;
    return this.dados.editar(input.clienteId, {
      empresa,
      cnpj: cnpj.valor,
      email: email?.valor ?? null,
    });
  }
}
