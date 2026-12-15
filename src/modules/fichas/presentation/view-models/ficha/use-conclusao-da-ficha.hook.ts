import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { CARACTERES_DO_CNPJ, normalizarCnpj } from "@/shared/kernel/cnpj";

import { useFichaDoContexto } from "./ficha.context";
import { atalhoDoCnpjEmUso, hrefDoClienteCriado } from "./ficha.presenter";
import { useConcluirFichaMutation } from "./ficha.queries";

const ERRO_DA_CONCLUSAO = "Não foi possível concluir o formulário. Tente novamente.";

type ErroDaConclusao = { texto: string; atalho?: { href: string; rotulo: string } };

export function useConclusaoDaFicha() {
  const ficha = useFichaDoContexto();
  const router = useRouter();
  const conclusao = useConcluirFichaMutation();
  const refDoResultado = useRef<HTMLParagraphElement>(null);
  const transferencia = ficha.tipo === "transferencia";
  const [cnpj, setCnpj] = useState(() =>
    transferencia ? formatarCnpj(ficha.dados.empresa.cnpj) : "",
  );
  const [saiuDoCnpj, setSaiuDoCnpj] = useState(false);
  const [concluindo, setConcluindo] = useState(false);
  const [erro, setErro] = useState<ErroDaConclusao | undefined>();
  const [falha, setFalha] = useState<string | undefined>();
  const [clienteId, setClienteId] = useState<string | null>(null);

  useEffect(() => {
    if (clienteId) refDoResultado.current?.focus();
  }, [clienteId]);

  const concluir = async () => {
    setConcluindo(true);
    setErro(undefined);
    setFalha(undefined);
    try {
      const fichaId = await ficha.salvarPendentes();
      if (!fichaId) return;
      const resultado = await conclusao.mutateAsync({ fichaId, cnpj });
      if (!resultado.ok) {
        const texto = resultado.error.message || ERRO_DA_CONCLUSAO;
        const { fields } = resultado.error;
        if (fields) setErro({ texto, atalho: atalhoDoCnpjEmUso(fields) });
        else setFalha(texto);
        return;
      }
      setClienteId(resultado.data.clienteId);
      router.refresh();
    } catch (excecao) {
      console.error("Falha ao concluir o formulário", excecao);
      setFalha(mensagemDaFalha(excecao));
    } finally {
      setConcluindo(false);
    }
  };

  const completo = normalizarCnpj(cnpj).length === CARACTERES_DO_CNPJ;
  const erroDoCnpj =
    saiuDoCnpj && !completo
      ? { texto: cnpj ? "Informe o CNPJ completo." : "Informe o CNPJ emitido." }
      : undefined;

  return {
    visivel: ficha.acoes.concluir || !!clienteId,
    cnpj,
    aoMudarCnpj: (novo: string) => {
      setCnpj(novo);
      setErro(undefined);
      setFalha(undefined);
    },
    podeConcluir: completo,
    aoSairDoCnpj: () => setSaiuDoCnpj(true),
    concluindo,
    aoConcluir: () => void concluir(),
    erro: erroDoCnpj ?? erro,
    falha,
    hrefDoCliente: clienteId ? hrefDoClienteCriado(clienteId) : undefined,
    refDoResultado,
    transferencia,
  };
}
