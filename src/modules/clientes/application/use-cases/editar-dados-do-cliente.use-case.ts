import type {
  EditarDadosDoClienteInput,
  EditarDadosDoClientePort,
} from "@/modules/clientes/application/ports/in/editar-dados-do-cliente.provider";
import type { DadosDoClienteRepository } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { Cnpj } from "@/modules/clientes/domain/value-objects/cnpj.vo";
import { Email } from "@/modules/clientes/domain/value-objects/email.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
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

    const empresa = input.empresa.trim();
    const cnpj = Cnpj.criar(input.cnpj);
    const email = input.email.trim() ? Email.criar(input.email) : null;
    const invalidos: Record<string, string[]> = {
      ...(!empresa && { empresa: ["obrigatório"] }),
      ...(!cnpj.ok && { cnpj: [cnpj.error.message] }),
      ...(email && !email.ok && { email: [email.error.message] }),
    };
    if (!cnpj.ok || (email && !email.ok) || !empresa) {
      return err(new ValidationError("Dados de cliente inválidos", invalidos));
    }

    return this.dados.editar(input.clienteId, {
      empresa,
      cnpj: cnpj.value.valor,
      email: email ? email.value.valor : null,
    });
  }
}
