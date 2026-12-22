import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { hrefDaFicha } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import {
  recusaDoCnpjDigitado,
  recusaDoServidor,
  type RecusaDaAbertura,
} from "./nova-transferencia.presenter";
import { useCriarFichaDeTransferenciaMutation } from "./nova-transferencia.queries";

export function useNovaTransferencia() {
  const router = useRouter();
  const { mutateAsync: criar } = useCriarFichaDeTransferenciaMutation();
  const [cnpj, setCnpj] = useState("");
  const [abrindo, setAbrindo] = useState(false);
  const [recusa, setRecusa] = useState<RecusaDaAbertura | null>(null);

  const mudarCnpj = (cnpjMascarado: string) => {
    setCnpj(cnpjMascarado);
    setRecusa(null);
  };

  const abrir = async () => {
    const invalido = recusaDoCnpjDigitado(cnpj);
    if (invalido) {
      setRecusa(invalido);
      return;
    }
    setAbrindo(true);
    setRecusa(null);
    try {
      const criada = await criar(cnpj);
      if (!criada.ok) {
        setRecusa(recusaDoServidor(criada.error));
        return;
      }
      router.push(hrefDaFicha(criada.data.id));
    } catch (falha) {
      console.error("Falha ao abrir o formulário de transferência", falha);
      setRecusa({ mensagem: mensagemDaFalha(falha) });
    } finally {
      setAbrindo(false);
    }
  };

  return {
    cnpj,
    aoMudarCnpj: mudarCnpj,
    aoAbrir: () => void abrir(),
    abrindo,
    erro: recusa?.mensagem,
    atalho: recusa?.atalho,
  };
}
