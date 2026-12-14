import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { useFichaDoContexto } from "./ficha.context";
import { useGerirLinkMutation, useLinkDaFichaQuery } from "./ficha.queries";
import { enderecoDoLink, situacaoDoLink } from "./link-do-prospect.presenter";

const ERRO_DO_LINK = "Não foi possível mexer no link. Tente novamente.";
const ERRO_AO_CARREGAR = "Não foi possível carregar o link. Recarregue a página.";
const FALHA_AO_COPIAR = "Não deu para copiar. Selecione o endereço e copie.";

type Acao = "gerar" | "revogar";

const semAssinatura = () => () => {};
const origemDoNavegador = () => window.location.origin;
const origemNoServidor = () => "";

export function useLinkDoProspect(inicial?: LinkDaFichaDto | null) {
  const ficha = useFichaDoContexto();
  const router = useRouter();
  const gerir = useGerirLinkMutation();
  const origem = useSyncExternalStore(semAssinatura, origemDoNavegador, origemNoServidor);
  const [emCurso, setEmCurso] = useState<Acao | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const [aviso, setAviso] = useState<string | undefined>();
  const { fichaId } = ficha;
  const visivel = ficha.acoes.gerenciarLink;

  const consulta = useLinkDaFichaQuery(fichaId, visivel, inicial);

  const copiar = async (endereco: string) => {
    try {
      await navigator.clipboard.writeText(endereco);
      setAviso("Copiado.");
    } catch (falha) {
      console.error("Falha ao copiar o link", falha);
      setAviso(FALHA_AO_COPIAR);
    }
  };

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
      if (token) await copiar(enderecoDoLink(window.location.origin, token));
      if (ficha.jaGravada) router.refresh();
      else ficha.marcarLinkNaFichaNova(acao === "gerar");
    } catch (falha) {
      console.error("Falha ao mexer no link do formulário", falha);
      setErro(mensagemDaFalha(falha));
    } finally {
      setEmCurso(null);
    }
  };

  const link = consulta.data;
  const carregando = consulta.isLoading;
  const ativo = link?.estado === "ativo";
  const enviavel = ativo && link.token && origem ? enderecoDoLink(origem, link.token) : undefined;

  return {
    visivel,
    carregando,
    situacao: situacaoDoLink(link),
    link: enviavel ? { url: enviavel, aviso, aoCopiar: () => void copiar(enviavel) } : undefined,
    erro: erro ?? (consulta.isError ? ERRO_AO_CARREGAR : undefined),
    gerar:
      !ativo && !consulta.isError
        ? { ocupado: emCurso === "gerar", aoAcionar: () => void agir("gerar") }
        : undefined,
    revogar: ativo
      ? { ocupado: emCurso === "revogar", aoAcionar: () => void agir("revogar") }
      : undefined,
  };
}
