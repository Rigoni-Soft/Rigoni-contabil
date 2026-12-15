import { useState } from "react";
import { useRouter } from "next/navigation";

import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  ACEITAR_DOCUMENTO,
  type SocioParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import {
  anexarDocumentoDoClienteAction,
  obterLinkDoDocumentoDoClienteAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { somaDosTamanhos, validarDocumentoDaFicha } from "@/shared/kernel/documentos-da-ficha";

import { documentosDoCliente } from "./documentos-do-cliente.presenter";

const ERRO_AO_ANEXAR = "Não foi possível anexar o documento. Tente novamente.";
const ERRO_AO_ABRIR = "Não foi possível abrir o documento. Tente novamente.";

type Entrada = {
  clienteId: string;
  documentos: DocumentoDoClienteDto[];
  socios: SocioParaDocumento[];
  anexaveis: readonly string[];
};

export function useDocumentosDoCliente({ clienteId, documentos, socios, anexaveis }: Entrada) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [rotuloAvulso, setRotuloAvulso] = useState("");

  const executar = async (falha: string, operacao: () => Promise<string | undefined>) => {
    setErro(undefined);
    setOcupado(true);
    try {
      const mensagem = await operacao();
      if (mensagem !== undefined) {
        setErro(mensagem || falha);
        return;
      }
      router.refresh();
    } catch (excecao) {
      console.error("Falha ao mudar documento do Cliente", excecao);
      setErro(falha);
    } finally {
      setOcupado(false);
    }
  };

  const anexar = (
    categoria: string,
    arquivo: File,
    extra: { socioRef?: string; rotulo?: string } = {},
  ) => {
    const validacao = validarDocumentoDaFicha(arquivo.type, arquivo.size, somaDosTamanhos([]));
    if (validacao.erro) {
      setErro(validacao.erro);
      return;
    }
    void executar(ERRO_AO_ANEXAR, async () => {
      const formulario = new FormData();
      formulario.set("clienteId", clienteId);
      formulario.set("categoria", categoria);
      if (extra.socioRef) formulario.set("socioRef", extra.socioRef);
      if (extra.rotulo) formulario.set("rotulo", extra.rotulo);
      formulario.set("arquivo", arquivo);
      const resultado = await anexarDocumentoDoClienteAction(formulario);
      return resultado.ok ? undefined : resultado.error.message;
    });
  };

  const abrir = (documentoId: string) =>
    void executar(ERRO_AO_ABRIR, async () => {
      const resultado = await obterLinkDoDocumentoDoClienteAction({ documentoId });
      if (!resultado.ok) return resultado.error.message;
      window.open(resultado.data.url, "_blank", "noopener,noreferrer");
      return undefined;
    });

  const { grupos, podeAnexarOutros } = documentosDoCliente(documentos, socios, anexaveis, {
    anexar,
    abrir,
  });

  return {
    grupos,
    avulso: podeAnexarOutros
      ? {
          rotulo: rotuloAvulso,
          aoMudarRotulo: setRotuloAvulso,
          aoEscolher: (arquivo: File) => {
            anexar("outros", arquivo, { rotulo: rotuloAvulso.trim() });
            setRotuloAvulso("");
          },
        }
      : undefined,
    aceitar: ACEITAR_DOCUMENTO,
    ocupado,
    erro,
  };
}
