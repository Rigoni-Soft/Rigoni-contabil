import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { hrefDaFicha } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import { useCriarFichaDeAlteracaoMutation } from "./abrir-alteracao.queries";

export function useAbrirAlteracao(clienteId: string) {
  const router = useRouter();
  const { mutateAsync: criar } = useCriarFichaDeAlteracaoMutation();
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  const abrir = async () => {
    setAbrindo(true);
    setErro(undefined);
    try {
      const criada = await criar(clienteId);
      if (!criada.ok) {
        setErro(criada.error.message);
        setAbrindo(false);
        return;
      }
      router.push(hrefDaFicha(criada.data.id));
    } catch (falha) {
      console.error("Falha ao abrir o formulário de alteração", falha);
      setErro(mensagemDaFalha(falha));
      setAbrindo(false);
    }
  };

  return { aoAbrir: () => void abrir(), abrindo, erro };
}
