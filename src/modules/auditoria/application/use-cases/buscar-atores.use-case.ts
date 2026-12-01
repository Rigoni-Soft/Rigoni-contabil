import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { BuscarAtoresPort } from "@/modules/auditoria/application/ports/in/buscar-atores.provider";
import type { BuscaDeAtoresPort } from "@/modules/auditoria/application/ports/out/busca-de-atores.provider";
import type { SessaoPort } from "@/modules/auditoria/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { contarCaracteres, TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

export class BuscarAtores implements BuscarAtoresPort {
  constructor(
    private readonly busca: BuscaDeAtoresPort,
    private readonly sessao: SessaoPort,
  ) {}

  async execute(termo: string): Promise<Result<AtorEncontradoDto[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || ator.papel !== "admin") {
      return err(new ForbiddenError("Só Admin busca atores no feed de auditoria."));
    }

    const aparado = termo.trim();
    if (contarCaracteres(aparado) < TAMANHO_MINIMO_DO_TERMO_DE_BUSCA) return ok([]);

    return this.busca.buscar(aparado);
  }
}
