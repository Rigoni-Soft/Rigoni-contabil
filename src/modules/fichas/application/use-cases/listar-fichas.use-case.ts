import type {
  FichaResumoDto,
  FiltroDeFichasDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { ListarFichasPort } from "@/modules/fichas/application/ports/in/listar-fichas.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { EstadoDaFicha } from "@/modules/fichas/domain/value-objects/estado-da-ficha.vo";
import { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class ListarFichas implements ListarFichasPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
  ) {}

  async execute(filtro: FiltroDeFichasDto): Promise<Result<FichaResumoDto[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não vê Formulários."));
    }
    const tipo = filtro.tipo ? TipoDeFicha.criar(filtro.tipo) : null;
    if (tipo && !tipo.ok) return tipo;
    const estado = filtro.estado ? EstadoDaFicha.criar(filtro.estado) : null;
    if (estado && !estado.ok) return estado;
    return this.fichas.listar(filtro);
  }
}
