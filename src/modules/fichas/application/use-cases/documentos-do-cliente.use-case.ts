import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type {
  AnexarDocumentoDoClienteInput,
  AnexarDocumentoDoClientePort,
  ListarDocumentosDoClientePort,
  ObterLinkDoDocumentoDoClientePort,
} from "@/modules/fichas/application/ports/in/documentos-do-cliente.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { DocumentoDoClienteRepository } from "@/modules/fichas/application/ports/out/documento-do-cliente.repository";
import type { LinkDeArquivoPort } from "@/modules/fichas/application/ports/out/link-de-arquivo.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { GravadorDeDocumentoDaFicha } from "@/modules/fichas/application/services/gravador-de-documento-da-ficha.service";
import { identificarDocumento } from "@/modules/fichas/domain/services/identificacao-do-documento.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import {
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

const PASTA_DAS_ALTERACOES = "alteracoes-contratuais";
const VALIDADE_DO_LINK_EM_SEGUNDOS = 120;

/** Depois da conclusão vale a regra da Ficha que parte de um Cliente que já existe. */
const COMO_FICHA_DE_CLIENTE_EXISTENTE = "alteracao";

export class AnexarDocumentoDoCliente implements AnexarDocumentoDoClientePort {
  private readonly gravador: GravadorDeDocumentoDaFicha;

  constructor(
    private readonly sessao: SessaoPort,
    private readonly documentos: DocumentoDoClienteRepository,
    arquivos: ArquivoDaFichaStorage,
  ) {
    this.gravador = new GravadorDeDocumentoDaFicha(arquivos);
  }

  async execute(
    input: AnexarDocumentoDoClienteInput,
  ): Promise<Result<{ id: string; versao: number }, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não anexa documento no Cliente."));
    }
    if (!ehCategoriaDeDocumento(input.categoria)) {
      return err(new ValidationError("Categoria de documento inválida."));
    }
    const identificacao = identificarDocumento(input.categoria, input.socioRef, input.rotulo);
    if (!identificacao.ok) return identificacao;
    if (!podeAnexarDocumentoNaFicha(ator, input.categoria, COMO_FICHA_DE_CLIENTE_EXISTENTE)) {
      return err(new ForbiddenError("Você não anexa este documento no Cliente."));
    }
    const arquivo = validarDocumentoDaFicha(input.arquivo.type, input.arquivo.size, 0);
    if (arquivo.erro !== undefined) return err(new ValidationError(arquivo.erro));

    const ehAlteracao = input.categoria === "alteracoes_contratuais";
    const gravado = await this.gravador.gravar(
      input.clienteId,
      input.arquivo,
      arquivo.extensao,
      (documento) =>
        this.documentos.registrar({
          ...documento,
          clienteId: input.clienteId,
          categoria: input.categoria,
          ...identificacao.value,
          ...(ehAlteracao
            ? { numeroDaAlteracao: input.numeroDaAlteracao, dataDaAlteracao: input.dataDaAlteracao }
            : {}),
        }),
      ehAlteracao ? PASTA_DAS_ALTERACOES : undefined,
    );
    if (!gravado.ok) return gravado;
    return ok({ id: gravado.value.id, versao: gravado.value.registro.versao });
  }
}

export class ListarDocumentosDoCliente implements ListarDocumentosDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly documentos: DocumentoDoClienteRepository,
  ) {}

  async execute(clienteId: string): Promise<Result<DocumentoDoClienteDto[], AppError>> {
    if (!(await this.sessao.usuarioAtual())) {
      return err(new ForbiddenError("Entre para ver os documentos do Cliente."));
    }
    return this.documentos.listar(clienteId);
  }
}

export class ObterLinkDoDocumentoDoCliente implements ObterLinkDoDocumentoDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly documentos: DocumentoDoClienteRepository,
    private readonly links: LinkDeArquivoPort,
  ) {}

  async execute(documentoId: string): Promise<Result<{ url: string }, AppError>> {
    if (!(await this.sessao.usuarioAtual())) {
      return err(new ForbiddenError("Entre para abrir o documento."));
    }
    const caminho = await this.documentos.caminhoDe(documentoId);
    if (!caminho.ok) return caminho;
    if (!caminho.value) return err(new NotFoundError("Documento não encontrado."));
    const link = await this.links.link(caminho.value, VALIDADE_DO_LINK_EM_SEGUNDOS);
    return link.ok ? ok({ url: link.value }) : link;
  }
}
