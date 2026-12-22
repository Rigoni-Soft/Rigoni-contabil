import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import { hrefDeProvidenciar } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { TAMANHO_MAXIMO_DO_MOTIVO } from "@/shared/kernel/minimos-da-ficha";

import { useFichaDoContexto } from "./ficha.context";
import { rotuloDoEstado, rotuloDoLider } from "./ficha.presenter";
import { useDelegaveisQuery, useTransitarFichaMutation } from "./ficha.queries";

const PAINEL_DA_DEVOLUCAO = "devolver-ficha";
const PAINEL_DA_DELEGACAO = "delegar-ficha";

const TEXTOS_DA_DEVOLUCAO = {
  titulo: "Devolver o formulário",
  rotulo: "Devolver",
  rotuloEmCurso: "Devolvendo…",
  campo: "Motivo da devolução (obrigatório)",
};
const TEXTOS_DO_PEDIDO_DE_ATUALIZACAO = {
  titulo: "Pedir atualização ao ADM",
  rotulo: "Pedir atualização",
  rotuloEmCurso: "Enviando…",
  campo: "O que precisa ser atualizado (obrigatório)",
};

const ERRO_DA_TRANSICAO = "Não foi possível concluir a ação. Tente novamente.";
const ERRO_DOS_LIDERES = "Não foi possível carregar os Líderes. Feche e tente novamente.";

const PAINEL_DO_CANCELAMENTO = "cancelar-ficha";
const PAINEL_DO_PEDIDO_DE_CANCELAMENTO = "pedir-cancelamento-da-ficha";
const PAINEL_DA_NEGATIVA = "negar-cancelamento-da-ficha";

const TEXTOS_DO_CANCELAMENTO = {
  titulo: "Cancelar o formulário",
  rotulo: "Cancelar formulário",
  rotuloEmCurso: "Cancelando…",
  campo: "Motivo do cancelamento (obrigatório)",
};
const TEXTOS_DO_PEDIDO_DE_CANCELAMENTO = {
  titulo: "Pedir o cancelamento do formulário",
  rotulo: "Pedir cancelamento",
  rotuloEmCurso: "Enviando…",
  campo: "Justificativa do pedido (obrigatória)",
};
const PAINEL_DO_ACEITE = "aceitar-cancelamento-da-ficha";

const TEXTOS_DO_ACEITE = {
  titulo: "Aceitar o cancelamento",
  rotulo: "Aceitar cancelamento",
  rotuloEmCurso: "Aceitando…",
  aviso:
    "A Ficha será cancelada e seus dados serão apagados em 90 dias. Não há como desfazer.",
};
const TEXTOS_DA_NEGATIVA = {
  titulo: "Negar o cancelamento",
  rotulo: "Negar cancelamento",
  rotuloEmCurso: "Negando…",
  campo: "Motivo de negar o pedido (obrigatório)",
};

type Transicao =
  | { acao: "confirmar" | "verificar" | "revogar_delegacao" | "anuir_cancelamento" }
  | { acao: "devolver" | "cancelar" | "negar_cancelamento"; motivo: string }
  | { acao: "pedir_cancelamento"; justificativa: string }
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
  const [situacaoVisivel, setSituacaoVisivel] = useState(false);

  const focarSituacao = () => {
    setSituacaoVisivel(true);
    refDaSituacao.current?.focus();
  };

  const lideres = useDelegaveisQuery(ficha.fichaId, delegando);
  const transicionar = useTransitarFichaMutation();

  const paraProvidenciar = hrefDeProvidenciar(ficha.fichaId ?? "");

  const transitar = async (transicao: Transicao, painelId?: string) => {
    if (emCurso) return;
    setEmCurso(transicao.acao);
    setFalha(null);
    try {
      const fichaId =
        transicao.acao === "confirmar" ? await ficha.salvarPendentes(true) : ficha.fichaId;
      if (!fichaId) return;
      const resultado = await transicionar.mutateAsync({ fichaId, ...transicao });
      if (!resultado.ok) {
        setFalha({ acao: transicao.acao, texto: resultado.error.message || ERRO_DA_TRANSICAO });
        return;
      }
      if (painelId) fecharModal(painelId);
      setMotivo("");
      setLiderId("");
      if (transicao.acao === "verificar") {
        router.push(paraProvidenciar);
        return;
      }
      router.refresh();
      focarSituacao();
    } catch (erro) {
      console.error("Falha na transição da Ficha", erro);
      setFalha({ acao: transicao.acao, texto: mensagemDaFalha(erro) });
    } finally {
      setEmCurso(null);
    }
  };

  const enviarDaBarra = async () => {
    setFalha(null);
    if (await ficha.enviar(true)) focarSituacao();
  };

  const erroDe = (acao: Transicao["acao"]) => (falha?.acao === acao ? falha.texto : undefined);
  const { acoes, estado } = ficha;

  const baseDoPainel = (
    painelId: string,
    textos: typeof TEXTOS_DO_CANCELAMENTO,
    acao: Transicao["acao"],
  ) => ({
    painelId,
    textos,
    pendente: emCurso === acao,
    erro: erroDe(acao),
    motivo,
    tamanhoMaximo: TAMANHO_MAXIMO_DO_MOTIVO,
    aoMudarMotivo: setMotivo,
    aoAbrir: () => {
      setFalha(null);
      setMotivo("");
      abrirModal(painelId);
    },
    aoFechar: () => fecharModal(painelId),
  });

  return {
    situacao: rotuloDoEstado(estado),
    situacaoVisivel,
    delegadoNome: ficha.delegadoNome,
    motivoDaDevolucao: ficha.motivo,
    refDaSituacao,
    erro:
      erroDe("confirmar") ??
      erroDe("verificar") ??
      erroDe("revogar_delegacao") ??
      ficha.erroDaBarra,
    pedidoDeCancelamento: ficha.pedidoDeCancelamento ?? undefined,
    cancelar: acoes.cancelar
      ? {
          ...baseDoPainel(PAINEL_DO_CANCELAMENTO, TEXTOS_DO_CANCELAMENTO, "cancelar"),
          aoConfirmar: () =>
            void transitar({ acao: "cancelar", motivo: motivo.trim() }, PAINEL_DO_CANCELAMENTO),
        }
      : undefined,
    pedirCancelamento: acoes.pedirCancelamento
      ? {
          ...baseDoPainel(
            PAINEL_DO_PEDIDO_DE_CANCELAMENTO,
            TEXTOS_DO_PEDIDO_DE_CANCELAMENTO,
            "pedir_cancelamento",
          ),
          aoConfirmar: () =>
            void transitar(
              { acao: "pedir_cancelamento", justificativa: motivo.trim() },
              PAINEL_DO_PEDIDO_DE_CANCELAMENTO,
            ),
        }
      : undefined,
    aceitarCancelamento: acoes.anuirCancelamento
      ? {
          painelId: PAINEL_DO_ACEITE,
          textos: TEXTOS_DO_ACEITE,
          pendente: emCurso === "anuir_cancelamento",
          erro: erroDe("anuir_cancelamento"),
          aoAbrir: () => {
            setFalha(null);
            abrirModal(PAINEL_DO_ACEITE);
          },
          aoFechar: () => fecharModal(PAINEL_DO_ACEITE),
          aoConfirmar: () => void transitar({ acao: "anuir_cancelamento" }, PAINEL_DO_ACEITE),
        }
      : undefined,
    negarCancelamento: acoes.negarCancelamento
      ? {
          ...baseDoPainel(PAINEL_DA_NEGATIVA, TEXTOS_DA_NEGATIVA, "negar_cancelamento"),
          variante: "outline" as const,
          aoConfirmar: () =>
            void transitar(
              { acao: "negar_cancelamento", motivo: motivo.trim() },
              PAINEL_DA_NEGATIVA,
            ),
        }
      : undefined,
    verificar: acoes.verificar
      ? {
          ocupado: emCurso === "verificar",
          aoAcionar: () => void transitar({ acao: "verificar" }),
        }
      : undefined,
    hrefDeProvidenciar: estado === "confirmada" && acoes.editar ? paraProvidenciar : undefined,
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
          textos: estado === "confirmada" ? TEXTOS_DO_PEDIDO_DE_ATUALIZACAO : TEXTOS_DA_DEVOLUCAO,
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
          lideres: lideres.data?.map((lider) => ({ id: lider.id, rotulo: rotuloDoLider(lider) })),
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
