import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  anexarDocumentoAction,
  listarDocumentosAction,
  removerDocumentoAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { validarDocumentoDaFicha } from "@/shared/kernel/documentos-da-ficha";

import {
  documentosDaFicha,
  pendenciasDeDocumentos,
  type SocioParaDocumento,
} from "./documentos.presenter";
import { fichaKeys } from "./ficha.queries";

const ERRO_AO_LISTAR = "Não foi possível carregar os documentos. Tente novamente.";
const ERRO_AO_ANEXAR = "Não foi possível anexar o documento. Tente novamente.";
const ERRO_AO_REMOVER = "Não foi possível remover o documento. Tente novamente.";
const ESTADOS_SEM_REMOCAO = ["confirmada", "concluida", "cancelada"];

type EntradaDoHook = {
  fichaId: string | null;
  estado: string;
  socios: SocioParaDocumento[];
  garantirFicha: () => Promise<string | null>;
};

export function useDocumentosDaFicha({ fichaId, estado, socios, garantirFicha }: EntradaDoHook) {
  const clienteDeConsultas = useQueryClient();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [rotuloAvulso, setRotuloAvulso] = useState("");

  const consulta = useQuery({
    queryKey: fichaKeys.documentos(fichaId),
    queryFn: async () => {
      const resultado = await listarDocumentosAction({ fichaId });
      if (!resultado.ok) throw new Error(resultado.error.message || ERRO_AO_LISTAR);
      return resultado.data;
    },
    enabled: fichaId !== null,
    staleTime: 30_000,
  });
  const documentos = consulta.data?.documentos ?? [];

  const executar = async (
    falha: string,
    operacao: (fichaDoDocumento: string) => Promise<string | undefined>,
  ) => {
    setErro(undefined);
    setOcupado(true);
    try {
      const alvo = await garantirFicha();
      if (!alvo) return;
      const mensagem = await operacao(alvo);
      if (mensagem !== undefined) {
        setErro(mensagem || falha);
        return;
      }
      await clienteDeConsultas.invalidateQueries({ queryKey: fichaKeys.documentos(alvo) });
    } catch (excecao) {
      console.error("Falha ao mudar documento da Ficha", excecao);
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
    const jaNaFicha = documentos.reduce((total, doc) => total + doc.tamanhoEmBytes, 0);
    const validacao = validarDocumentoDaFicha(arquivo.type, arquivo.size, jaNaFicha);
    if (validacao.erro) {
      setErro(validacao.erro);
      return;
    }
    void executar(ERRO_AO_ANEXAR, async (alvo) => {
      const formulario = new FormData();
      formulario.set("fichaId", alvo);
      formulario.set("categoria", categoria);
      if (extra.socioRef) formulario.set("socioRef", extra.socioRef);
      if (extra.rotulo) formulario.set("rotulo", extra.rotulo);
      formulario.set("arquivo", arquivo);
      const resultado = await anexarDocumentoAction(formulario);
      return resultado.ok ? undefined : resultado.error.message;
    });
  };

  const remover = (documentoId: string) =>
    void executar(ERRO_AO_REMOVER, async (alvo) => {
      const resultado = await removerDocumentoAction({ fichaId: alvo, documentoId });
      return resultado.ok ? undefined : resultado.error.message;
    });

  const {
    grupos,
    socios: gruposDosSocios,
    avulsos,
  } = documentosDaFicha(documentos, socios, {
    anexar,
    remover,
    removivel: !ESTADOS_SEM_REMOCAO.includes(estado),
  });

  return {
    grupos,
    gruposDosSocios,
    avulso: {
      linhas: avulsos,
      rotulo: rotuloAvulso,
      aoMudarRotulo: setRotuloAvulso,
      aoEscolher: (arquivo: File) => {
        anexar("outros", arquivo, { rotulo: rotuloAvulso.trim() });
        setRotuloAvulso("");
      },
    },
    ocupado,
    erro: erro ?? (consulta.isError ? ERRO_AO_LISTAR : undefined),
    pendencias: pendenciasDeDocumentos(consulta.data?.pendencias ?? []),
  };
}
