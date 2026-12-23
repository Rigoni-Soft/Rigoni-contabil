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
  const [gravados, setGravados] = useState(valores);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [sucesso, setSucesso] = useState<string | undefined>();

  const gravar = async (): Promise<boolean> => {
    setSalvando(true);
    setErro(undefined);
    setSucesso(undefined);
    const salvas: string[] = [];
    const falhou = (texto: string) => {
      setErro(salvas.length > 0 ? `Já salvas: ${salvas.join(", ")}. ${texto}` : texto);
      return false;
    };
    try {
      for (const { nome, marca } of marcasAlteradas(itens, valores, setores, gravados)) {
        const resultado = await marcacao.mutateAsync({ alvo, marca });
        if (!resultado.ok) {
          if (salvas.length > 0) router.refresh();
          return falhou(`${nome}: ${resultado.error.message || ERRO_AO_SALVAR}`);
        }
        salvas.push(nome);
        setGravados((atuais) => ({ ...atuais, [marca.chave]: valores[marca.chave] }));
      }
      return true;
    } catch (excecao) {
      console.error("Falha ao salvar as providências", excecao);
      return falhou(mensagemDaFalha(excecao));
    } finally {
      setSalvando(false);
    }
  };

  const avisarOuVoltar = () => {
    if (permanece) return setSucesso("Providências salvas.");
    router.push(voltarHref);
  };

  const salvar = async () => {
    if (!(await gravar())) return;
    avisarOuVoltar();
    router.refresh();
  };

  return {
    gravar,
    recarregar: () => router.refresh(),
    formulario: {
      grupos: gruposDoFormulario(itens, valores, setores, (chave, parcial) =>
        setValores((atuais) => ({ ...atuais, [chave]: { ...atuais[chave], ...parcial } })),
      ),
      salvando,
      erro,
      sucesso,
      aoSalvar: () => void salvar(),
      aoCancelar: () => router.push(voltarHref),
    },
  };
}
