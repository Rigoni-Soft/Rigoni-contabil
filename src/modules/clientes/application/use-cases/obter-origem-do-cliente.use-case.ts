import type { OrigemDoClienteDto } from "@/modules/clientes/application/dtos/origem-do-cliente.dto";
import type { ObterOrigemDoClientePort } from "@/modules/clientes/application/ports/in/obter-origem-do-cliente.provider";
import type { OrigemDoClienteRepository } from "@/modules/clientes/application/ports/out/origem-do-cliente.repository";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class ObterOrigemDoCliente implements ObterOrigemDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly origens: OrigemDoClienteRepository,
  ) {}

  async execute(clienteId: string): Promise<Result<OrigemDoClienteDto | null, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !(pode(ator, "ver") || pode(ator, "ver_ficha"))) {
      return err(new ForbiddenError("Você não vê este Cliente."));
    }
    return this.origens.obter(clienteId);
  }
}
