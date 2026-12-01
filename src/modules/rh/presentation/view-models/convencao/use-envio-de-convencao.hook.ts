import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";

import { enviarConvencaoAction } from "./convencao.actions";
import { lerEnvioDoFormulario } from "./convencao.presenter";

const ID_DO_ARQUIVO = "convencao-arquivo";

export type Props = { clienteId: string };

export function useEnvioDeConvencao({ clienteId }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [arquivo, setArquivo] = useState<File>();
  const [erro, setErro] = useState<string>();
  const [chave, setChave] = useState(0);

  useEffect(() => {
    if (erro) document.getElementById(ID_DO_ARQUIVO)?.focus();
  }, [erro]);
  return {
    arquivo,
    chave,
    pendente,
    erro,
    onArquivo: (a: File | undefined) => {
      setArquivo(a);
      setErro(undefined);
    },
    onEnviar: () => {
      const lido = lerEnvioDoFormulario(clienteId, arquivo);
      if (!lido.ok) return setErro(lido.erro);
      setErro(undefined);
      iniciar(async () => {
        try {
          const resultado = await enviarConvencaoAction(lido.formData);
          if (!resultado.ok) return setErro(resultado.error.message);
          setArquivo(undefined);
          setChave((c) => c + 1);
          router.refresh();
        } catch (e) {
          console.error("Falha ao enviar a convenção", e);
          setErro(mensagemDaFalha(e));
        }
      });
    },
  };
}
