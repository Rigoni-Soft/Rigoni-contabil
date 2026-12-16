import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";

import {
  gruposDoFormulario,
  marcasAlteradas,
  valoresDoFormulario,
  type ProvidenciaParaMostrar,
  type ValoresDaProvidencia,
} from "./providencias.presenter";
import { useMarcarProvidenciaMutation, type AlvoDasProvidencias } from "./providencias.queries";

const ERRO_AO_SALVAR = "Não foi possível salvar as providências. Tente novamente.";

export type EntradaDoProvidenciar = {
  alvo: AlvoDasProvidencias;
  itens: readonly ProvidenciaParaMostrar[];
  setores: { valor: string; rotulo: string }[];
  voltarHref: string;
  permanece?: boolean;
};

export function useProvidenciar({
  alvo,
  itens,
  setores,
  voltarHref,
  permanece = false,
}: EntradaDoProvidenciar) {
  const router = useRouter();
  const marcacao = useMarcarProvidenciaMutation();
  const [valores, setValores] = useState<Record<string, ValoresDaProvidencia>>(() =>
    Object.fromEntries(itens.map((item) => [item.chave, valoresDoFormulario(item)])),
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [sucesso, setSucesso] = useState<string | undefined>();

  const salvar = async () => {
    setSalvando(true);
    setErro(undefined);
    setSucesso(undefined);
    try {
      for (const { nome, marca } of marcasAlteradas(itens, valores, setores)) {
        const resultado = await marcacao.mutateAsync({ alvo, marca });
        if (!resultado.ok) {
          setErro(`${nome}: ${resultado.error.message || ERRO_AO_SALVAR}`);
          setSalvando(false);
          return;
        }
      }
      if (permanece) {
        setSucesso("Providências salvas.");
        setSalvando(false);
      } else {
        router.push(voltarHref);
      }
      router.refresh();
    } catch (excecao) {
      console.error("Falha ao salvar as providências", excecao);
      setErro(mensagemDaFalha(excecao));
      setSalvando(false);
    }
  };

  return {
    grupos: gruposDoFormulario(itens, valores, setores, (chave, parcial) =>
      setValores((atuais) => ({ ...atuais, [chave]: { ...atuais[chave], ...parcial } })),
    ),
    salvando,
    erro,
    sucesso,
    aoSalvar: () => void salvar(),
    aoCancelar: () => router.push(voltarHref),
  };
}
