import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { useFichaDoContexto } from "./ficha.context";
import { useGerirLinkMutation, useLinkDaFichaQuery } from "./ficha.queries";
import { linkParaEnviar, situacaoDoLink } from "./link-do-prospect.presenter";

const PAINEL_DE_OUTRO_LINK = "gerar-outro-link";

const ERRO_DO_LINK = "Não foi possível mexer no link. Tente novamente.";
const ERRO_AO_CARREGAR = "Não foi possível carregar o link. Recarregue a página.";

type Acao = "gerar" | "revogar" | "reabrir";
type Copiavel = "url" | "mensagem";

export function useLinkDoProspect(inicial?: LinkDaFichaDto | null) {
  const ficha = useFichaDoContexto();
  const router = useRouter();
  const gerir = useGerirLinkMutation();
  const refDoTitulo = useRef<HTMLElement>(null);
  const [emCurso, setEmCurso] = useState<Acao | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const [novo, setNovo] = useState<{ url: string; mensagem: string } | undefined>();
  const [aviso, setAviso] = useState<{ qual: Copiavel; texto: string } | undefined>();
  const { fichaId } = ficha;
  const visivel = ficha.acoes.gerenciarLink;

  const consulta = useLinkDaFichaQuery(fichaId, visivel, inicial);

  const agir = async (acao: Acao) => {
    if (emCurso) return;
    setEmCurso(acao);
    setErro(undefined);
    setAviso(undefined);
    try {
      const alvo = await ficha.salvarPendentes();
      if (!alvo) return;
      const resultado = await gerir.mutateAsync({ fichaId: alvo, acao });
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_DO_LINK);
        return;
      }
      const { token } = resultado.data;
      setNovo(token ? linkParaEnviar(window.location.origin, token) : undefined);
      fecharModal(PAINEL_DE_OUTRO_LINK);
      if (ficha.jaGravada) router.refresh();
      else ficha.marcarLinkNaFichaNova(acao !== "revogar");
      refDoTitulo.current?.focus();
    } catch (falha) {
      console.error("Falha ao mexer no link da Ficha", falha);
      setErro(mensagemDaFalha(falha));
    } finally {
      setEmCurso(null);
    }
  };

  const copiar = async (qual: Copiavel) => {
    if (!novo) return;
    try {
      await navigator.clipboard.writeText(novo[qual]);
      setAviso({ qual, texto: "Copiado." });
    } catch (falha) {
      console.error("Falha ao copiar o link", falha);
      setAviso({ qual, texto: "Não deu para copiar. Selecione o texto e copie." });
    }
  };

  const link = consulta.data;
  const carregando = consulta.isLoading;

  return {
    visivel,
    carregando,
    situacao: situacaoDoLink(link),
    novo: novo && {
      ...novo,
      avisoDoLink: aviso?.qual === "url" ? aviso.texto : undefined,
      avisoDaMensagem: aviso?.qual === "mensagem" ? aviso.texto : undefined,
      aoCopiar: (qual: Copiavel) => void copiar(qual),
    },
    erro: erro ?? (consulta.isError ? ERRO_AO_CARREGAR : undefined),
    refDoTitulo,
    gerar:
      !carregando && !consulta.isError && !link
        ? { ocupado: emCurso === "gerar", aoAcionar: () => void agir("gerar") }
        : undefined,
    reabrir:
      link && link.estado !== "ativo"
        ? { ocupado: emCurso === "reabrir", aoAcionar: () => void agir("reabrir") }
        : undefined,
    revogar:
      link?.estado === "ativo"
        ? { ocupado: emCurso === "revogar", aoAcionar: () => void agir("revogar") }
        : undefined,
    gerarOutro: link
      ? {
          painelId: PAINEL_DE_OUTRO_LINK,
          pendente: emCurso === "gerar",
          erro,
          aoAbrir: () => {
            setErro(undefined);
            abrirModal(PAINEL_DE_OUTRO_LINK);
          },
          aoFechar: () => fecharModal(PAINEL_DE_OUTRO_LINK),
          aoConfirmar: () => void agir("gerar"),
        }
      : undefined,
  };
}
