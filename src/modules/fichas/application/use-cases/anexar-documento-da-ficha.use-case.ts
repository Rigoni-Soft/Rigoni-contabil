import type {
  AnexarDocumentoDaFichaInput,
  AnexarDocumentoDaFichaOutput,
  AnexarDocumentoDaFichaPort,
} from "@/modules/fichas/application/ports/in/anexar-documento-da-ficha.provider";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { normalizarMime } from "@/shared/kernel/anexo";
import {
  CATEGORIA_OUTROS,
  ehCategoriaDeDocumento,
  ehCategoriaDoSocio,
  podeAnexarDocumentoNaFicha,
  TAMANHO_MAXIMO_DO_ROTULO,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

const TAMANHO_MAXIMO_DA_REFERENCIA_DO_SOCIO = 64;

type Identificacao = { socioRef: string | null; rotulo: string | null };

function identificar(
  categoria: string,
  socioRef: string | undefined,
  rotulo: string | undefined,
): Result<Identificacao, ValidationError> {
  if (ehCategoriaDoSocio(categoria)) return identificarDoSocio(socioRef?.trim() ?? "");
  if (categoria === CATEGORIA_OUTROS) return identificarOutros(rotulo?.trim() ?? "");
  return ok({ socioRef: null, rotulo: null });
}

function identificarDoSocio(socio: string): Result<Identificacao, ValidationError> {
  if (socio === "" || socio.length > TAMANHO_MAXIMO_DA_REFERENCIA_DO_SOCIO) {
    return err(new ValidationError("Informe de qual sócio é o documento."));
  }
  return ok({ socioRef: socio, rotulo: null });
}

function identificarOutros(rotulo: string): Result<Identificacao, ValidationError> {
  if (rotulo === "" || rotulo.length > TAMANHO_MAXIMO_DO_ROTULO) {
    return err(new ValidationError("Dê um nome ao documento (até 80 caracteres)."));
  }
  return ok({ socioRef: null, rotulo });
}

export class AnexarDocumentoDaFicha implements AnexarDocumentoDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
    private readonly arquivos: ArquivoDaFichaStorage,
  ) {}

  async execute(
    input: AnexarDocumentoDaFichaInput,
  ): Promise<Result<AnexarDocumentoDaFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não anexa documento na Ficha."));
    }
    if (!ehCategoriaDeDocumento(input.categoria)) {
      return err(new ValidationError("Categoria de documento inválida."));
    }
    const identificacao = identificar(input.categoria, input.socioRef, input.rotulo);
    if (!identificacao.ok) return identificacao;

    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Ficha não encontrada."));
    if (lida.value.estado.valor === "cancelada") {
      return err(new ConflictError("A Ficha foi cancelada e não aceita documento."));
    }
    if (!podeAnexarDocumentoNaFicha(ator, input.categoria, lida.value.tipo.valor)) {
      return err(new ForbiddenError("Você não anexa este documento na Ficha."));
    }

    const existentes = await this.documentos.listar(input.fichaId);
    if (!existentes.ok) return existentes;
    const jaNaFicha = existentes.value.reduce((soma, doc) => soma + doc.tamanhoEmBytes, 0);
    const arquivo = validarDocumentoDaFicha(input.arquivo.type, input.arquivo.size, jaNaFicha);
    if (arquivo.erro !== undefined) return err(new ValidationError(arquivo.erro));

    const id = crypto.randomUUID();
    const caminho = `${input.fichaId}/${id}.${arquivo.extensao}`;
    const enviado = await this.arquivos.enviar(caminho, input.arquivo);
    if (!enviado.ok) return enviado;

    const registrado = await this.documentos.registrar({
      id,
      fichaId: input.fichaId,
      categoria: input.categoria,
      ...identificacao.value,
      caminho,
      nomeDoArquivo: input.arquivo.name,
      tipoMime: normalizarMime(input.arquivo.type),
      tamanhoEmBytes: input.arquivo.size,
    });
    if (!registrado.ok) {
      await this.descartarOrfao(caminho);
      return registrado;
    }
    return ok({ id, versao: registrado.value.versao });
  }

  private async descartarOrfao(caminho: string): Promise<void> {
    const removido = await this.arquivos.remover([caminho]);
    if (!removido.ok) console.error("Arquivo da Ficha ficou sem registro:", caminho);
  }
}
