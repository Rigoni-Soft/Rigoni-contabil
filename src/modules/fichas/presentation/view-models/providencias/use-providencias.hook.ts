import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";

import {
  gruposDeProvidencias,
  marcaDoFormulario,
  OPCOES_DE_ESTADO,
  rotuloDoValor,
  valoresDoFormulario,
  type ProvidenciaEmEdicao,
  type ProvidenciaParaMostrar,
  type ValoresDaProvidencia,
} from "./providencias.presenter";
import { useMarcarProvidenciaMutation, type AlvoDasProvidencias } from "./providencias.queries";

const ERRO_AO_SALVAR = "Não foi possível salvar a providência. Tente novamente.";

type EntradaDoHook = {
  alvo: AlvoDasProvidencias;
  itens: readonly ProvidenciaParaMostrar[];
  setores: { valor: string; rotulo: string }[];
  podeMarcar: boolean;
};

type Edicao = { chave: string; valores: ValoresDaProvidencia };

export function useProvidencias({ alvo, itens, setores, podeMarcar }: EntradaDoHook) {
  const router = useRouter();
  const marcacao = useMarcarProvidenciaMutation();
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const [chaveParaFocar, setChaveParaFocar] = useState<string | undefined>();

  const rotulosDeSetor = Object.fromEntries(setores.map((setor) => [setor.valor, setor.rotulo]));
  const grupos = gruposDeProvidencias(itens, rotulosDeSetor);
  const item = itens.find((candidato) => candidato.chave === edicao?.chave);

  const fechar = (chave: string) => {
    setChaveParaFocar(chave);
    setEdicao(null);
    setErro(undefined);
  };

  const salvar = async () => {
    if (!edicao || !item) return;
    setErro(undefined);
    try {
      const marca = marcaDoFormulario(
        item,
        edicao.valores,
        setores.map((setor) => setor.valor),
      );
      const resultado = await marcacao.mutateAsync({ alvo, marca });
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_AO_SALVAR);
        return;
      }
      fechar(edicao.chave);
      router.refresh();
    } catch (excecao) {
      console.error("Falha ao salvar a providência", excecao);
      setErro(mensagemDaFalha(excecao));
    }
  };

  const emEdicao: ProvidenciaEmEdicao | undefined =
    edicao && item
      ? {
          chave: edicao.chave,
          valores: edicao.valores,
          aoMudar: (parcial) =>
            setEdicao({ chave: edicao.chave, valores: { ...edicao.valores, ...parcial } }),
          opcoesDeEstado: OPCOES_DE_ESTADO,
          rotuloDoValor: rotuloDoValor(item),
          opcoesDeSetor: item.acessoAPortal ? setores : undefined,
          salvando: marcacao.isPending,
          erro,
          aoSalvar: () => void salvar(),
          aoCancelar: () => fechar(edicao.chave),
        }
      : undefined;

  return {
    grupos,
    emEdicao,
    chaveParaFocar,
    aoEditar: podeMarcar
      ? (chave: string) => {
          const escolhida = itens.find((candidato) => candidato.chave === chave);
          if (!escolhida) return;
          setChaveParaFocar(undefined);
          setErro(undefined);
          setEdicao({ chave, valores: valoresDoFormulario(escolhida) });
        }
      : undefined,
  };
}
