import type { ClienteDoSocietarioDto } from "@/modules/clientes/application/dtos/cliente-do-societario.dto";
import type { ConsultarClienteDoSocietarioPort } from "@/modules/clientes/application/ports/in/consultar-cliente-do-societario.provider";
import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { usaTelaDoSocietario } from "@/shared/kernel/papeis";
import { err, type Result } from "@/shared/kernel/result";

export class ConsultarClienteDoSocietario implements ConsultarClienteDoSocietarioPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly consulta: ClienteQueryPort,
  ) {}

  async execute(clienteId: string): Promise<Result<ClienteDoSocietarioDto | null, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !usaTelaDoSocietario(ator.papel, ator.setor)) {
      return err(new ForbiddenError("Esta tela é do Societário."));
    }
    return this.consulta.buscarClienteDoSocietario(clienteId);
  }
}
