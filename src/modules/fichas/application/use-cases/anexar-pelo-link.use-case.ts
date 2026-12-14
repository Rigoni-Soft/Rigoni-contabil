import type {
  AnexarPeloLinkInput,
  AnexarPeloLinkPort,
} from "@/modules/fichas/application/ports/in/anexar-pelo-link.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { ProspectRepository } from "@/modules/fichas/application/ports/out/prospect.repository";
import { abrirParaEscrever } from "@/modules/fichas/application/services/escrita-pelo-link.service";
import { UPLOADS_POR_MINUTO } from "@/modules/fichas/domain/services/acesso-do-prospect.service";
import { identificarDocumento } from "@/modules/fichas/domain/services/identificacao-do-documento.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { normalizarMime } from "@/shared/kernel/anexo";
import {
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";
import { SETOR_ADM } from "@/shared/kernel/setores";

const COMO_O_ADM = { papel: "funcionario", setor: SETOR_ADM };

export class AnexarPeloLink implements AnexarPeloLinkPort {
  constructor(
    private readonly prospects: ProspectRepository,
    private readonly arquivos: ArquivoDaFichaStorage,
    private readonly agora: () => Date = () => new Date(),
  ) {}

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
    const jaNaFicha = ficha.documentos.reduce((soma, doc) => soma + doc.tamanhoEmBytes, 0);
    const arquivo = validarDocumentoDaFicha(input.arquivo.type, input.arquivo.size, jaNaFicha);
    if (arquivo.erro !== undefined) return err(new ValidationError(arquivo.erro));

    const id = crypto.randomUUID();
    const caminho = `${ficha.fichaId}/${id}.${arquivo.extensao}`;
    const enviado = await this.arquivos.enviar(caminho, input.arquivo);
    if (!enviado.ok) return enviado;
    const registrado = await this.prospects.registrarDocumento(hash, {
      id,
      categoria: input.categoria,
      ...identificacao.value,
      caminho,
      nomeDoArquivo: input.arquivo.name,
      tipoMime: normalizarMime(input.arquivo.type),
      tamanhoEmBytes: input.arquivo.size,
    });
    if (registrado.ok) return ok(undefined);
    const removido = await this.arquivos.remover([caminho]);
    if (!removido.ok) console.error("Arquivo da Ficha ficou sem registro:", caminho);
    return registrado;
  }
}
