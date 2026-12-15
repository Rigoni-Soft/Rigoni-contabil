import type { DocumentosDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ListarDocumentosDaFichaPort } from "@/modules/fichas/application/ports/in/listar-documentos-da-ficha.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import {
  pendenciasDeDocumentos,
  sociosDoPasso,
} from "@/modules/fichas/domain/services/pendencias-de-documentos.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ListarDocumentosDaFicha implements ListarDocumentosDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
  ) {}

  async execute(fichaId: string): Promise<Result<DocumentosDaFichaDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não vê Formulários."));
    }
    const lida = await this.fichas.buscarPorId(fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    const lista = await this.documentos.listar(fichaId);
    if (!lista.ok) return lista;

    const pendencias = pendenciasDeDocumentos(
      lida.value.tipo.valor,
      sociosDoPasso(lida.value.passos.socios),
      lista.value,
    );
    return ok({ documentos: lista.value, pendencias });
  }
}
