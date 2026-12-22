import type { ProvidenciaDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ListarProvidenciasDoClientePort } from "@/modules/fichas/application/ports/in/listar-providencias-do-cliente.provider";
import type { ProvidenciaRepository } from "@/modules/fichas/application/ports/out/providencia.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class ListarProvidenciasDoCliente implements ListarProvidenciasDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly providencias: ProvidenciaRepository,
  ) {}

  async execute(clienteId: string): Promise<Result<ProvidenciaDoClienteDto[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "marcar_providencia")) {
      return err(new ForbiddenError("Só o Societário vê as providências."));
    }
    return this.providencias.listarDoCliente(clienteId);
  }
}
