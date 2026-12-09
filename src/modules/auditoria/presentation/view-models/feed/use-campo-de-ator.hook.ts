import { useEffect, useState } from "react";

import {
  atorParaOpcao,
  orientacaoDoTermo,
} from "@/modules/auditoria/presentation/view-models/feed/feed.presenter";
import { useBuscarAtores } from "@/modules/auditoria/presentation/view-models/feed/feed.queries";
import {
  contarCaracteres,
  ESPERA_DO_TERMO_DE_BUSCA_MS,
  TAMANHO_MINIMO_DO_TERMO_DE_BUSCA,
} from "@/shared/kernel/texto";

const ID_DO_CAMPO = "ator-busca";
const ID_LISTA = "feed-ator-lista";
const ERRO_DE_BUSCA = "Não foi possível buscar usuários. Tente de novo.";
const idOpcao = (indice: number) => `feed-ator-opcao-${indice}`;

type UseCampoDeAtorInput = {
  definirAtor: (id: string) => void;
  limparAviso: () => void;
  rotulosDeSetor: Record<string, string>;
};

export function useCampoDeAtor({ definirAtor, limparAviso, rotulosDeSetor }: UseCampoDeAtorInput) {
  const [termo, setTermo] = useState("");
  const [termoDebounced, setTermoDebounced] = useState("");
  const [escolhido, setEscolhido] = useState<{ id: string; nome: string } | null>(null);
  const [indiceAtivo, setIndiceAtivo] = useState<number | null>(null);
  const [aberta, setAberta] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTermoDebounced(termo.trim()), ESPERA_DO_TERMO_DE_BUSCA_MS);
    return () => clearTimeout(timer);
  }, [termo]);

  const query = useBuscarAtores(termoDebounced);
  const consultavel = contarCaracteres(termo.trim()) >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA;
  const estavel = termoDebounced === termo.trim();
  const atual = consultavel && estavel;
  const opcoes = (atual ? (query.data?.atores ?? []) : []).map((ator) =>
    atorParaOpcao(ator, rotulosDeSetor),
  );
  const indiceValido =
    aberta && indiceAtivo !== null && indiceAtivo < opcoes.length ? indiceAtivo : null;
  const erroDeBusca = atual && query.isError ? ERRO_DE_BUSCA : undefined;

  const reiniciar = () => {
    setTermo("");
    setTermoDebounced("");
    setIndiceAtivo(null);
  };

  const mudarTermo = (novo: string) => {
    setTermo(novo);
    setIndiceAtivo(null);
    setAberta(true);
    limparAviso();
  };

  const escolher = (id: string) => {
    const opcao = opcoes.find((candidata) => candidata.id === id);
    if (!opcao) return;
    setEscolhido({ id, nome: opcao.nome });
    definirAtor(id);
    limparAviso();
    reiniciar();
  };

  const focar = () => document.getElementById(ID_DO_CAMPO)?.focus();

  const remover = () => {
    focar();
    setEscolhido(null);
    definirAtor("");
  };

  const destacar = (evento: React.KeyboardEvent, proximo: (anterior: number | null) => number) => {
    if (opcoes.length === 0) return;
    evento.preventDefault();
    setAberta(true);
    const indice = Math.max(0, Math.min(proximo(indiceAtivo), opcoes.length - 1));
    setIndiceAtivo(indice);
    document.getElementById(idOpcao(indice))?.scrollIntoView?.({ block: "nearest" });
  };

  const aoTeclar: React.KeyboardEventHandler<HTMLInputElement> = (evento) => {
    if (evento.key === "Escape") return mudarTermo("");
    if (evento.key === "ArrowDown") {
      return destacar(evento, (anterior) => (anterior === null ? 0 : anterior + 1));
    }
    if (evento.key === "ArrowUp") {
      return destacar(evento, (anterior) => (anterior ?? opcoes.length) - 1);
    }
    if (evento.key !== "Enter" || indiceValido === null) return;
    evento.preventDefault();
    escolher(opcoes[indiceValido].id);
  };

  const limpar = () => {
    setEscolhido(null);
    reiniciar();
  };

  const campo = {
    termo,
    onTermoChange: mudarTermo,
    onKeyDown: aoTeclar,
    onAbrir: () => setAberta(true),
    onFechar: () => setAberta(false),
    aberta,
    buscando: consultavel && (!estavel || query.isFetching),
    orientacao: erroDeBusca ? "" : orientacaoDoTermo(termo, atual && query.isSuccess, !!opcoes[0]),
    erroDeBusca,
    opcoes,
    temMais: atual && !!query.data?.temMais,
    indiceAtivo: indiceValido,
    onDestacar: setIndiceAtivo,
    onEscolher: escolher,
    escolhido,
    onRemover: remover,
    idCampo: ID_DO_CAMPO,
    idLista: ID_LISTA,
    idOpcao,
  };

  const pendente = !escolhido && termo.trim() !== "";

  return { campo, limpar, focar, pendente };
}
