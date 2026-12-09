import type { DadosDoClienteDto } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import type { ConsultarDadosDoClientePort } from "@/modules/clientes/application/ports/in/consultar-dados-do-cliente.provider";
import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class ConsultarDadosDoCliente implements ConsultarDadosDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly consulta: ClienteQueryPort,
  ) {}

  async execute(clienteId: string): Promise<Result<DadosDoClienteDto | null, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "editar_dados_do_cliente")) {
      return err(new ForbiddenError("Só o Admin e o ADM editam os dados do Cliente."));
    }
    return this.consulta.buscarDadosDoCliente(clienteId);
  }
}
