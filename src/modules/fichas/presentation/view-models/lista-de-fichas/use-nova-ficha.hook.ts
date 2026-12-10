import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { criarFichaDeAberturaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { hrefDaFicha } from "./lista-de-fichas.presenter";

const ERRO_AO_CRIAR = "Não foi possível criar a Ficha. Tente novamente.";

export function useNovaFicha() {
  const router = useRouter();
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  const aoCriar = async () => {
    setPendente(true);
    setErro(undefined);
    try {
      const resultado = await criarFichaDeAberturaAction();
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_AO_CRIAR);
        return;
      }
      router.push(hrefDaFicha(resultado.data.id));
    } catch (falha) {
      console.error("Falha ao criar a Ficha", falha);
      setErro(mensagemDaFalha(falha));
    } finally {
      setPendente(false);
    }
  };

  return { pendente, erro, aoCriar: () => void aoCriar() };
}
