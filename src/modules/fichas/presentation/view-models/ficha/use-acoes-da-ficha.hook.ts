import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import {
  listarDelegaveisAction,
  transitarFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { TAMANHO_MAXIMO_DO_MOTIVO } from "@/shared/kernel/minimos-da-ficha";

import { useFichaDoContexto } from "./ficha.context";
import { rotuloDoEstado, rotuloDoLider } from "./ficha.presenter";

const PAINEL_DA_DEVOLUCAO = "devolver-ficha";
const PAINEL_DA_DELEGACAO = "delegar-ficha";

const ERRO_DA_TRANSICAO = "Não foi possível concluir a ação. Tente novamente.";
const ERRO_DOS_LIDERES = "Não foi possível carregar os Líderes. Feche e tente novamente.";

type Transicao =
  | { acao: "confirmar" | "revogar_delegacao" }
  | { acao: "devolver"; motivo: string }
  | { acao: "delegar"; liderId: string };

export function useAcoesDaFicha() {
  const ficha = useFichaDoContexto();
  const router = useRouter();
  const refDaSituacao = useRef<HTMLElement>(null);
  const [emCurso, setEmCurso] = useState<Transicao["acao"] | null>(null);
  const [falha, setFalha] = useState<{ acao: Transicao["acao"]; texto: string } | null>(null);
  const [motivo, setMotivo] = useState("");
  const [liderId, setLiderId] = useState("");
  const [delegando, setDelegando] = useState(false);

  const lideres = useQuery({
    queryKey: ["fichas", "delegaveis", ficha.fichaId],
    queryFn: async () => {
      const resultado = await listarDelegaveisAction({ fichaId: ficha.fichaId });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data.map((lider) => ({ id: lider.id, rotulo: rotuloDoLider(lider) }));
    },
    enabled: delegando && !!ficha.fichaId,
  });

  const transitar = async (transicao: Transicao, painelId?: string) => {
    if (emCurso) return;
    setEmCurso(transicao.acao);
    setFalha(null);
    try {
      const fichaId =
        transicao.acao === "confirmar" ? await ficha.salvarPendentes(true) : ficha.fichaId;
      if (!fichaId) return;
      const resultado = await transitarFichaAction({ fichaId, ...transicao });
      if (!resultado.ok) {
        setFalha({ acao: transicao.acao, texto: resultado.error.message || ERRO_DA_TRANSICAO });
        return;
      }
      if (painelId) fecharModal(painelId);
      setMotivo("");
      setLiderId("");
      router.refresh();
      refDaSituacao.current?.focus();
    } catch (erro) {
      console.error("Falha na transição da Ficha", erro);
      setFalha({ acao: transicao.acao, texto: mensagemDaFalha(erro) });
    } finally {
      setEmCurso(null);
    }
  };

  const enviarDaBarra = async () => {
    setFalha(null);
    if (await ficha.enviar(true)) refDaSituacao.current?.focus();
  };

  const erroDe = (acao: Transicao["acao"]) => (falha?.acao === acao ? falha.texto : undefined);
  const { acoes, estado } = ficha;

  return {
    situacao: rotuloDoEstado(estado),
    delegadoNome: ficha.delegadoNome,
    motivoDaDevolucao: ficha.motivo,
    refDaSituacao,
    erro: erroDe("confirmar") ?? erroDe("revogar_delegacao") ?? ficha.erroDaBarra,
    confirmar: acoes.confirmar
      ? {
          rotulo: estado === "rascunho" ? "Confirmar agora" : "Confirmar",
          ocupado: emCurso === "confirmar",
          aoAcionar: () => void transitar({ acao: "confirmar" }),
        }
      : undefined,
    enviarAoAdm:
      acoes.confirmar && ficha.podeEnviarDaqui
        ? { ocupado: ficha.enviando, aoAcionar: () => void enviarDaBarra() }
        : undefined,
    devolver: acoes.devolver
      ? {
          painelId: PAINEL_DA_DEVOLUCAO,
          pendente: emCurso === "devolver",
          erro: erroDe("devolver"),
          motivo,
          tamanhoMaximo: TAMANHO_MAXIMO_DO_MOTIVO,
          aoMudarMotivo: setMotivo,
          aoAbrir: () => {
            setFalha(null);
            abrirModal(PAINEL_DA_DEVOLUCAO);
          },
          aoFechar: () => fecharModal(PAINEL_DA_DEVOLUCAO),
          aoConfirmar: () =>
            void transitar({ acao: "devolver", motivo: motivo.trim() }, PAINEL_DA_DEVOLUCAO),
        }
      : undefined,
    delegar: acoes.delegar
      ? {
          painelId: PAINEL_DA_DELEGACAO,
          pendente: emCurso === "delegar",
          erro: erroDe("delegar") ?? (lideres.isError ? ERRO_DOS_LIDERES : undefined),
          lideres: lideres.data,
          liderId,
          aoEscolher: setLiderId,
          aoAbrir: () => {
            setFalha(null);
            setDelegando(true);
            if (lideres.isError) void lideres.refetch();
            abrirModal(PAINEL_DA_DELEGACAO);
          },
          aoFechar: () => fecharModal(PAINEL_DA_DELEGACAO),
          aoConfirmar: () => void transitar({ acao: "delegar", liderId }, PAINEL_DA_DELEGACAO),
        }
      : undefined,
    revogar: acoes.revogarDelegacao
      ? {
          ocupado: emCurso === "revogar_delegacao",
          aoAcionar: () => void transitar({ acao: "revogar_delegacao" }),
        }
      : undefined,
  };
}
