import { useEffect, useRef, useState } from "react";

import type { AtalhoDeLink } from "@/presentation/components/atoms/link-de-acao.component";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { CARACTERES_DO_CNPJ, normalizarCnpj } from "@/shared/kernel/cnpj";

import { atalhoDoCnpjEmUso, hrefDoClienteCriado, type TipoDoAssistente } from "./ficha.presenter";
import { useConcluirFichaMutation } from "./ficha.queries";

const ERRO_DA_CONCLUSAO = "Não foi possível concluir o formulário. Tente novamente.";

const ERRO_DAS_PROVIDENCIAS =
  "O formulário não foi concluído porque as providências não foram salvas. Corrija o erro acima e tente de novo.";

function avisoDoCnpj(tipo: TipoDoAssistente, cnpj: string): string {
  if (tipo !== "abertura") return "Preencha o CNPJ no formulário antes de concluir.";
  return cnpj ? "Informe o CNPJ completo." : "Informe o CNPJ emitido.";
}

type ErroDaConclusao = { texto: string; atalho?: AtalhoDeLink };

export type EntradaDaConclusao = {
  fichaId: string;
  tipo: TipoDoAssistente;
  cnpjDaFicha?: string;
  antesDeConcluir?: () => Promise<boolean>;
  aoFalhar?: () => void;
};

export function useConclusaoDaFicha({
  fichaId,
  tipo,
  cnpjDaFicha = "",
  antesDeConcluir,
  aoFalhar,
}: EntradaDaConclusao) {
  const conclusao = useConcluirFichaMutation();
  const refDoResultado = useRef<HTMLParagraphElement>(null);
  const [cnpj, setCnpj] = useState(() => (tipo === "abertura" ? "" : formatarCnpj(cnpjDaFicha)));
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
      if (antesDeConcluir && !(await antesDeConcluir())) {
        setFalha(ERRO_DAS_PROVIDENCIAS);
        return;
      }
      const resultado = await conclusao.mutateAsync({ fichaId, cnpj });
      if (!resultado.ok) {
        const texto = resultado.error.message || ERRO_DA_CONCLUSAO;
        const { fields } = resultado.error;
        if (fields) setErro({ texto, atalho: atalhoDoCnpjEmUso(fields) });
        else setFalha(texto);
        aoFalhar?.();
        return;
      }
      setClienteId(resultado.data.clienteId);
    } catch (excecao) {
      console.error("Falha ao concluir o formulário", excecao);
      setFalha(mensagemDaFalha(excecao));
    } finally {
      setConcluindo(false);
    }
  };

  const completo = normalizarCnpj(cnpj).length === CARACTERES_DO_CNPJ;
  const erroDoCnpj = saiuDoCnpj && !completo ? { texto: avisoDoCnpj(tipo, cnpj) } : undefined;

  return {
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
    tipo,
  };
}
