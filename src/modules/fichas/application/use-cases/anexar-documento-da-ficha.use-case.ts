import type {
  AnexarDocumentoDaFichaInput,
  AnexarDocumentoDaFichaOutput,
  AnexarDocumentoDaFichaPort,
} from "@/modules/fichas/application/ports/in/anexar-documento-da-ficha.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { GravadorDeDocumentoDaFicha } from "@/modules/fichas/application/services/gravador-de-documento-da-ficha.service";
import { identificarDocumento } from "@/modules/fichas/domain/services/identificacao-do-documento.service";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import {
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  somaDosTamanhos,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

export class AnexarDocumentoDaFicha implements AnexarDocumentoDaFichaPort {
  private readonly gravador: GravadorDeDocumentoDaFicha;

  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
    arquivos: ArquivoDaFichaStorage,
  ) {
    this.gravador = new GravadorDeDocumentoDaFicha(arquivos);
  }

  async execute(
    input: AnexarDocumentoDaFichaInput,
  ): Promise<Result<AnexarDocumentoDaFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não anexa documento no formulário."));
    }
    if (!ehCategoriaDeDocumento(input.categoria)) {
      return err(new ValidationError("Categoria de documento inválida."));
    }
    const identificacao = identificarDocumento(input.categoria, input.socioRef, input.rotulo);
    if (!identificacao.ok) return identificacao;

    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    if (lida.value.estado.valor === "cancelada") {
      return err(new ConflictError("O formulário foi cancelado e não aceita documento."));
    }
    if (!podeAnexarDocumentoNaFicha(ator, input.categoria, lida.value.tipo.valor)) {
      return err(new ForbiddenError("Você não anexa este documento no formulário."));
    }

    const existentes = await this.documentos.listar(input.fichaId);
    if (!existentes.ok) return existentes;
    const arquivo = validarDocumentoDaFicha(
      input.arquivo.type,
      input.arquivo.size,
      somaDosTamanhos(existentes.value),
    );
    if (arquivo.erro !== undefined) return err(new ValidationError(arquivo.erro));

    const gravado = await this.gravador.gravar(
      input.fichaId,
      input.arquivo,
      arquivo.extensao,
      (documento) =>
        this.documentos.registrar({
          ...documento,
          fichaId: input.fichaId,
          categoria: input.categoria,
          ...identificacao.value,
        }),
    );
    if (!gravado.ok) return gravado;
    return ok({ id: gravado.value.id, versao: gravado.value.registro.versao });
  }
}
