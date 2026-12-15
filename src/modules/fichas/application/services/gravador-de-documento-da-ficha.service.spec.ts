import { ConflictError } from "@/shared/errors/conflict.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

import {
  ArquivoDaFichaStorageEmMemoria,
  arquivoDeTeste,
} from "../../../../../test-support/fichas-falsas";
import { GravadorDeDocumentoDaFicha } from "./gravador-de-documento-da-ficha.service";

function montar() {
  const arquivos = new ArquivoDaFichaStorageEmMemoria();
  return { arquivos, gravador: new GravadorDeDocumentoDaFicha(arquivos) };
}

describe("GravadorDeDocumentoDaFicha", () => {
  it("sobe o arquivo na pasta da Ficha e entrega o documento ao registro", async () => {
    const { arquivos, gravador } = montar();
    const registrar = jest.fn().mockResolvedValue(ok({ versao: 2 }));

    const gravado = await gravador.gravar(
      "ficha-1",
      arquivoDeTeste("  rg/../x.pdf ", "image/png; charset=binary", 10),
      "png",
      registrar,
    );

    expect(gravado.ok && gravado.value.registro).toEqual({ versao: 2 });
    const [documento] = registrar.mock.calls[0];
    expect(documento).toEqual({
      id: gravado.ok && gravado.value.id,
      caminho: `ficha-1/${documento.id}.png`,
      nomeDoArquivo: "rg..x.pdf",
      tipoMime: "image/png",
      tamanhoEmBytes: 10,
    });
    expect(arquivos.enviados).toEqual([documento.caminho]);
    expect(arquivos.removidos).toEqual([]);
  });

  it("se o registro falha, tira o arquivo do Storage e devolve o erro do registro", async () => {
    const { arquivos, gravador } = montar();
    const falha = new ConflictError("Já existe.");

    const gravado = await gravador.gravar("ficha-1", arquivoDeTeste(), "pdf", async () =>
      err(falha),
    );

    expect(!gravado.ok && gravado.error).toBe(falha);
    expect(arquivos.removidos).toEqual(arquivos.enviados);
    expect(arquivos.removidos).toHaveLength(1);
  });

  it("se o envio falha, não registra", async () => {
    const { arquivos, gravador } = montar();
    jest
      .spyOn(arquivos, "enviar")
      .mockResolvedValue(err(new PersistenciaError("Não foi possível enviar o arquivo.")));
    const registrar = jest.fn();

    const gravado = await gravador.gravar("ficha-1", arquivoDeTeste(), "pdf", registrar);

    expect(gravado.ok).toBe(false);
    expect(registrar).not.toHaveBeenCalled();
  });
});
