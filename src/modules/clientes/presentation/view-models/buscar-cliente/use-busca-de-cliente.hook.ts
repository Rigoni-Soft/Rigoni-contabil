import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { ehDoAdm, usaCadastroDoRh, usaTelaDoSocietario } from "@/shared/kernel/papeis";
import { ROTA_ADM, ROTA_RH, ROTA_SOCIETARIO } from "@/shared/kernel/setores";

import { useBuscarCliente, type EntradaDaBusca } from "./use-buscar-cliente.hook";

export type { EntradaDaBusca };

const ID_LISTA = "buscar-cliente-lista";
const idOpcao = (indice: number) => `buscar-cliente-opcao-${indice}`;

function rotaDaTelaPropriaDoCliente(papel: string, setor: string, id: string): string | null {
  if (papel === "admin") return `/clientes/${id}`;
  if (usaCadastroDoRh(papel, setor)) return `/clientes/${id}?voltarPara=${ROTA_RH}`;
  if (ehDoAdm(papel, setor)) return `/clientes/${id}?voltarPara=${ROTA_ADM}`;
  if (usaTelaDoSocietario(papel, setor)) return `/clientes/${id}?voltarPara=${ROTA_SOCIETARIO}`;
  return null;
}

export function useBuscaDeCliente({
  papel,
  setor,
  setorEhRecepcao,
  apenasSnMei = false,
}: EntradaDaBusca) {
  const router = useRouter();
  const {
    termo,
    setTermo,
    inativos,
    setInativos,
    buscando,
    falhaDaBusca,
    semResultado,
    tentarBuscarDeNovo,
    abrindo,
    falhaAoAbrir,
    sugestoesVisiveis,
    clienteSelecionado,
    selecionarCliente,
    fecharPainel,
    readOnly,
    podeAtribuirResponsavel,
  } = useBuscarCliente({ papel, setor, setorEhRecepcao, apenasSnMei });

  const aoSelecionar = (id: string) => {
    const rota = rotaDaTelaPropriaDoCliente(papel, setor, id);
    if (rota) return router.push(rota);
    selecionarCliente(id);
  };

  const [indiceAtivo, setIndiceAtivo] = useState<number | null>(null);
  const indiceAtivoValido =
    indiceAtivo !== null && indiceAtivo < sugestoesVisiveis.length ? indiceAtivo : null;

  const tituloPainelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (clienteSelecionado) tituloPainelRef.current?.focus();
  }, [clienteSelecionado]);

  const campoRef = useRef<HTMLInputElement>(null);
  const tentarNovamente = () => {
    campoRef.current?.focus();
    tentarBuscarDeNovo();
  };

  const aoTeclar: React.KeyboardEventHandler<HTMLInputElement> = (evento) => {
    if (sugestoesVisiveis.length === 0) return;

    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setIndiceAtivo((atual) =>
        atual === null ? 0 : Math.min(atual + 1, sugestoesVisiveis.length - 1),
      );
      return;
    }
    if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setIndiceAtivo((atual) =>
        atual === null ? sugestoesVisiveis.length - 1 : Math.max(atual - 1, 0),
      );
      return;
    }
    if (evento.key === "Escape") return setTermo("");
    if (evento.key !== "Enter" || indiceAtivoValido === null) return;

    evento.preventDefault();
    aoSelecionar(sugestoesVisiveis[indiceAtivoValido].id);
  };

  return {
    painel: clienteSelecionado
      ? {
          titulo: readOnly ? "Visualizar cadastro operacional" : "Editar cadastro operacional",
          tituloRef: tituloPainelRef,
          onNovaBusca: fecharPainel,
          cadastro: {
            dados: clienteSelecionado,
            ator: { papel, setor },
            readOnly,
            podeAtribuirResponsavel,
            onCancelar: fecharPainel,
            aoSalvar: {
              tipo: "fechar" as const,
              executar: () => {
                fecharPainel();
                router.refresh();
              },
            },
          },
        }
      : undefined,
    busca: {
      termo,
      onTermoChange: setTermo,
      inativos,
      onInativosChange: setInativos,
      onKeyDown: aoTeclar,
      buscando,
      campoRef,
      falhaDaBusca,
      semResultado,
      onTentarNovamente: tentarNovamente,
      abrindo,
      falhaAoAbrir,
      sugestoes: sugestoesVisiveis.map((sugestao) => ({
        id: sugestao.id,
        empresa: sugestao.empresa,
        cnpj: formatarCnpj(sugestao.cnpj),
        situacao: sugestao.situacao,
        iniciaEm: sugestao.iniciaEm,
      })),
      indiceAtivo: indiceAtivoValido,
      onDestacar: setIndiceAtivo,
      onSelecionar: aoSelecionar,
      idLista: ID_LISTA,
      idOpcao,
    },
  };
}
