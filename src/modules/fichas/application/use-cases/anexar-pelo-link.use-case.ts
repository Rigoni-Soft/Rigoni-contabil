import type {
  AnexarPeloLinkInput,
  AnexarPeloLinkPort,
} from "@/modules/fichas/application/ports/in/anexar-pelo-link.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { ProspectRepository } from "@/modules/fichas/application/ports/out/prospect.repository";
import { abrirParaEscrever } from "@/modules/fichas/application/services/escrita-pelo-link.service";
import { GravadorDeDocumentoDaFicha } from "@/modules/fichas/application/services/gravador-de-documento-da-ficha.service";
import { UPLOADS_POR_MINUTO } from "@/modules/fichas/domain/services/acesso-do-prospect.service";
import { identificarDocumento } from "@/modules/fichas/domain/services/identificacao-do-documento.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import {
  COMO_O_ADM,
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  somaDosTamanhos,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

export class AnexarPeloLink implements AnexarPeloLinkPort {
  private readonly gravador: GravadorDeDocumentoDaFicha;

  constructor(
    private readonly prospects: ProspectRepository,
    arquivos: ArquivoDaFichaStorage,
    private readonly agora: () => Date = () => new Date(),
  ) {
    this.gravador = new GravadorDeDocumentoDaFicha(arquivos);
  }

  async execute(input: AnexarPeloLinkInput): Promise<Result<void, AppError>> {
    const aberta = await abrirParaEscrever(
      this.prospects,
      input.token,
      { tipo: "upload", maximo: UPLOADS_POR_MINUTO },
      this.agora(),
    );
    if (!aberta.ok) return aberta;
    const { hash, ficha } = aberta.value;
    if (!ficha.aceitou) {
      return err(new ForbiddenError("Leia o aviso e dê o consentimento antes de anexar."));
    }
    if (!ehCategoriaDeDocumento(input.categoria)) {
      return err(new ValidationError("Categoria de documento inválida."));
    }
    if (!podeAnexarDocumentoNaFicha(COMO_O_ADM, input.categoria, ficha.tipo)) {
      return err(new ForbiddenError("Este documento não se anexa por aqui."));
    }
    const identificacao = identificarDocumento(input.categoria, input.socioRef, input.rotulo);
    if (!identificacao.ok) return identificacao;
    const arquivo = validarDocumentoDaFicha(
      input.arquivo.type,
      input.arquivo.size,
      somaDosTamanhos(ficha.documentos),
    );
    if (arquivo.erro !== undefined) return err(new ValidationError(arquivo.erro));

    const gravado = await this.gravador.gravar(
      ficha.fichaId,
      input.arquivo,
      arquivo.extensao,
      (documento) =>
        this.prospects.registrarDocumento(hash, {
          ...documento,
          categoria: input.categoria,
          ...identificacao.value,
        }),
    );
    return gravado.ok ? ok(undefined) : gravado;
  }
}
