import type {
  RemoverDocumentoDaFichaInput,
  RemoverDocumentoDaFichaPort,
} from "@/modules/fichas/application/ports/in/remover-documento-da-ficha.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import {
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

const ESTADOS_SEM_REMOCAO = ["confirmada", "concluida", "cancelada"];

export class RemoverDocumentoDaFicha implements RemoverDocumentoDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
    private readonly arquivos: ArquivoDaFichaStorage,
  ) {}

  async execute(input: RemoverDocumentoDaFichaInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não remove documento do formulário."));
    }
    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const existentes = await this.documentos.listar(input.fichaId);
    if (!existentes.ok) return existentes;
    const documento = existentes.value.find((doc) => doc.id === input.documentoId);
    if (!documento) return err(new NotFoundError("Documento não encontrado."));

    const permitido =
      ehCategoriaDeDocumento(documento.categoria) &&
      podeAnexarDocumentoNaFicha(ator, documento.categoria, lida.value.tipo.valor);
    if (!permitido) return err(new ForbiddenError("Você não remove este documento do formulário."));
    if (ESTADOS_SEM_REMOCAO.includes(lida.value.estado.valor)) {
      return err(new ConflictError("Depois da confirmação o documento só ganha nova versão."));
    }

    const removido = await this.documentos.remover(input.documentoId);
    if (!removido.ok) return removido;
    const apagado = await this.arquivos.remover([removido.value.caminho]);
    if (!apagado.ok) console.error("Arquivo da Ficha ficou sem registro:", removido.value.caminho);
    return ok(undefined);
  }
}
