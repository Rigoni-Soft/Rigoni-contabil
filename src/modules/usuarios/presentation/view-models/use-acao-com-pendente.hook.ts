import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { pessoasKeys } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.queries";

type Resultado = { ok: true } | { ok: false; error: { code: string; message: string } };

const FALHA_PARCIAL = "INCONSISTENT_STATE";

export function useAcaoComPendente(mensagemFalha: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  const executar = async (acao: () => Promise<Resultado>): Promise<boolean> => {
    setPendente(true);
    setErro(undefined);
    try {
      const resultado = await acao();
      if (!resultado.ok) setErro(resultado.error.message);
      if (resultado.ok || resultado.error.code === FALHA_PARCIAL) {
        void queryClient.invalidateQueries({ queryKey: pessoasKeys.todas });
        router.refresh();
      }
      return resultado.ok;
    } catch {
      setErro(mensagemFalha);
      return false;
    } finally {
      setPendente(false);
    }
  };

  const limparErro = () => setErro(undefined);

  return { pendente, erro, executar, limparErro };
}
