import { useEffect, useState } from "react";

import type { CampoDeAtorProps } from "@/presentation/components/molecules/campo-de-ator.component";
import { useBuscarAtores } from "@/modules/auditoria/presentation/view-models/feed/feed.queries";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";
import { rotuloDoSetor } from "@/shared/kernel/setores";
import { contarCaracteres, TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

const DEBOUNCE_MS = 300;
const ID_LISTA = "feed-ator-lista";
const idOpcao = (indice: number) => `feed-ator-opcao-${indice}`;

function orientacaoDoTermo(termo: string, buscou: boolean, achou: boolean): string {
  const tamanho = contarCaracteres(termo.trim());
  if (tamanho === 0) return "";
  if (tamanho < TAMANHO_MINIMO_DO_TERMO_DE_BUSCA) {
    return `Digite ao menos ${TAMANHO_MINIMO_DO_TERMO_DE_BUSCA} letras.`;
  }
  return buscou && !achou ? "Nenhum usuário encontrado." : "";
}

/** `definirAtor` grava o id escolhido (ou vazio) no campo `ator` do formulário do filtro. */
export function useCampoDeAtor(
  definirAtor: (id: string) => void,
  rotulosDeSetor: Record<string, string>,
) {
  const [termo, setTermo] = useState("");
  const [termoDebounced, setTermoDebounced] = useState("");
  const [escolhido, setEscolhido] = useState<{ id: string; nome: string } | null>(null);
  const [indiceAtivo, setIndiceAtivo] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setTermoDebounced(termo.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [termo]);

  const query = useBuscarAtores(termoDebounced);
  const encontrados = query.data ?? [];
  const opcoes = (
    contarCaracteres(termo.trim()) >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA ? encontrados : []
  ).map((ator) => ({
    id: ator.id,
    nome: ator.nome,
    detalhe: `${rotuloDoSetor(rotulosDeSetor, ator.setor)} · ${PAPEL_LABEL[ator.papel] ?? ator.papel}`,
  }));
  const indiceValido = indiceAtivo !== null && indiceAtivo < opcoes.length ? indiceAtivo : null;

  const escolher = (id: string) => {
    const opcao = opcoes.find((candidata) => candidata.id === id);
    if (!opcao) return;
    setEscolhido({ id, nome: opcao.nome });
    definirAtor(id);
    setTermo("");
    setTermoDebounced("");
    setIndiceAtivo(null);
  };

  const remover = () => {
    setEscolhido(null);
    definirAtor("");
  };

  const aoTeclar: React.KeyboardEventHandler<HTMLInputElement> = (evento) => {
    if (evento.key === "Escape") return setTermo("");
    if (opcoes.length === 0) return;
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setIndiceAtivo((atual) => (atual === null ? 0 : Math.min(atual + 1, opcoes.length - 1)));
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setIndiceAtivo((atual) => (atual === null ? opcoes.length - 1 : Math.max(atual - 1, 0)));
    } else if (evento.key === "Enter" && indiceValido !== null) {
      evento.preventDefault();
      escolher(opcoes[indiceValido].id);
    }
  };

  const limpar = () => {
    setEscolhido(null);
    setTermo("");
    setTermoDebounced("");
    setIndiceAtivo(null);
  };

  const campo: CampoDeAtorProps = {
    termo,
    onTermoChange: setTermo,
    onKeyDown: aoTeclar,
    buscando: query.isFetching,
    orientacao: orientacaoDoTermo(termo, termoDebounced === termo.trim(), opcoes.length > 0),
    opcoes,
    indiceAtivo: indiceValido,
    onDestacar: setIndiceAtivo,
    onEscolher: escolher,
    escolhido,
    onRemover: remover,
    idLista: ID_LISTA,
    idOpcao,
  };

  return { campo, limpar };
}
