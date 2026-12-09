import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

type Resultado = { ok: true } | { ok: false; error: { message: string } };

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
      if (!resultado.ok) {
        setErro(resultado.error.message);
        return false;
      }
      void queryClient.invalidateQueries({ queryKey: ["usuarios", "pessoas"] });
      router.refresh();
      return true;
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
