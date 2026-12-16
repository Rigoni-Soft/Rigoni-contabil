import { useState } from "react";
import { useRouter } from "next/navigation";

import { abrirEmNovaAba } from "@/presentation/lib/abrir-em-nova-aba";
import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  ACEITAR_DOCUMENTO,
  type SocioParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import { obterLinkDoDocumentoDoClienteAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { validarDocumentoDaFicha } from "@/shared/kernel/documentos-da-ficha";

import { alteracaoInformada, documentosDoCliente } from "./documentos-do-cliente.presenter";
import { useAnexarDocumentoDoClienteMutation } from "./documentos-do-cliente.queries";

const ERRO_AO_ANEXAR = "Não foi possível anexar o documento. Tente novamente.";
const ERRO_AO_ABRIR = "Não foi possível abrir o documento. Tente novamente.";
const ERRO_DE_ABA_BLOQUEADA =
  "O navegador bloqueou a nova aba. Libere pop-ups deste site e tente de novo.";

type Entrada = {
  clienteId: string;
  documentos: DocumentoDoClienteDto[];
  socios: SocioParaDocumento[];
  anexaveis: readonly string[];
  proximoNumeroDeAlteracao: number | null;
  hoje: string;
};

export function useDocumentosDoCliente({
  clienteId,
  documentos,
  socios,
  anexaveis,
  proximoNumeroDeAlteracao,
  hoje,
}: Entrada) {
  const router = useRouter();
  const { mutateAsync: enviar } = useAnexarDocumentoDoClienteMutation();
  const [alteracao, setAlteracao] = useState({
    numero: proximoNumeroDeAlteracao === null ? "" : String(proximoNumeroDeAlteracao),
    data: hoje,
  });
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
    extra: {
      socioRef?: string;
      rotulo?: string;
      numeroDaAlteracao?: number;
      dataDaAlteracao?: string;
      aoAnexar?: () => void;
    } = {},
  ) => {
    if (ocupado) return;
    const validacao = validarDocumentoDaFicha(arquivo.type, arquivo.size, 0);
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
      if (extra.numeroDaAlteracao)
        formulario.set("numeroDaAlteracao", String(extra.numeroDaAlteracao));
      if (extra.dataDaAlteracao) formulario.set("dataDaAlteracao", extra.dataDaAlteracao);
      formulario.set("arquivo", arquivo);
      const resultado = await enviar(formulario);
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

  const anexarAlteracao = (arquivo: File) => {
    const informada = alteracaoInformada(alteracao.numero, alteracao.data, hoje);
    if (informada.impedimento !== undefined) {
      setErro(informada.impedimento);
      return;
    }
    const { numeroDaAlteracao, dataDaAlteracao } = informada;
    anexar("alteracoes_contratuais", arquivo, {
      numeroDaAlteracao,
      dataDaAlteracao,
      aoAnexar: () =>
        setAlteracao({
          numero: String(Math.max(proximoNumeroDeAlteracao ?? 0, numeroDaAlteracao + 1)),
          data: hoje,
        }),
    });
  };

  return {
    grupos,
    alteracao: anexaveis.includes("alteracoes_contratuais")
      ? {
          ...alteracao,
          hoje,
          impedimento: alteracaoInformada(alteracao.numero, alteracao.data, hoje).impedimento,
          aoMudar: (parcial: Partial<typeof alteracao>) =>
            setAlteracao((atual) => ({ ...atual, ...parcial })),
          aoEscolher: anexarAlteracao,
        }
      : undefined,
    avulso: podeAnexarOutros
      ? {
          rotulo: rotuloAvulso,
          aoMudarRotulo: setRotuloAvulso,
          aoEscolher: (arquivo: File) => {
            if (rotuloAvulso.trim() === "") {
              setErro("Preencha o nome do documento antes de anexar.");
              return;
            }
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
