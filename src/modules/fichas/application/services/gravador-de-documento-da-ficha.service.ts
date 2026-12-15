import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { AppError } from "@/shared/errors/app.error";
import { normalizarMime } from "@/shared/kernel/anexo";
import { nomeDoArquivoDaFicha } from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

export type DocumentoGravado = {
  id: string;
  caminho: string;
  nomeDoArquivo: string;
  tipoMime: string;
  tamanhoEmBytes: number;
};

/**
 * Sobe o arquivo no Storage e registra o documento; se o registro falha, o arquivo some do
 * Storage. Quem chama decide como registrar (sessão do ADM ou link do prospect).
 */
export class GravadorDeDocumentoDaFicha {
  constructor(private readonly arquivos: ArquivoDaFichaStorage) {}

  async gravar<T>(
    fichaId: string,
    arquivo: File,
    extensao: string,
    registrar: (documento: DocumentoGravado) => Promise<Result<T, AppError>>,
  ): Promise<Result<{ id: string; registro: T }, AppError>> {
    const id = crypto.randomUUID();
    const caminho = `${fichaId}/${id}.${extensao}`;
    const enviado = await this.arquivos.enviar(caminho, arquivo);
    if (!enviado.ok) return enviado;

    const registrado = await registrar({
      id,
      caminho,
      nomeDoArquivo: nomeDoArquivoDaFicha(arquivo.name),
      tipoMime: normalizarMime(arquivo.type),
      tamanhoEmBytes: arquivo.size,
    });
    if (registrado.ok) return ok({ id, registro: registrado.value });

    const removido = await this.arquivos.remover([caminho]);
    if (!removido.ok) console.error("Arquivo da Ficha ficou sem registro:", caminho);
    return err(registrado.error);
  }
}
