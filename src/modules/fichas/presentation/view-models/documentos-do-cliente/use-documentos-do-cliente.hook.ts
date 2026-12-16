import { useState } from "react";
import { useRouter } from "next/navigation";

import { abrirEmNovaAba } from "@/presentation/lib/abrir-em-nova-aba";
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
const ERRO_DE_ABA_BLOQUEADA =
  "O navegador bloqueou a nova aba. Libere pop-ups deste site e tente de novo.";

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
    extra: { socioRef?: string; rotulo?: string; aoAnexar?: () => void } = {},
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
      if (!resultado.ok) return resultado.error.message;
      extra.aoAnexar?.();
      return undefined;
    });
  };

  const abrir = (documentoId: string) =>
    void executar(ERRO_AO_ABRIR, async () => {
      const aba = await abrirEmNovaAba(() => obterLinkDoDocumentoDoClienteAction({ documentoId }));
      if (aba.tipo === "erro") return aba.mensagem;
      if (aba.tipo === "bloqueada") return ERRO_DE_ABA_BLOQUEADA;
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
            anexar("outros", arquivo, {
              rotulo: rotuloAvulso.trim(),
              aoAnexar: () => setRotuloAvulso(""),
            });
          },
        }
      : undefined,
    aceitar: ACEITAR_DOCUMENTO,
    ocupado,
    erro,
  };
}
