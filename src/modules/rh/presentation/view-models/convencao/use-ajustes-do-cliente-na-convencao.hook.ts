import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import type { ConvencoesDoClienteDto } from "@/modules/rh/application/dtos/convencao.dto";
import type { ActionResult } from "@/shared/dtos/action-result.dto";

import { definirConvencaoDoEmpregadoAction, definirInterruptoresAction } from "./convencao.actions";
import { empregadosDosAjustes, sindicatosDoCliente } from "./convencao.presenter";

export type Props = { dados: ConvencoesDoClienteDto };

export function useAjustesDoClienteNaConvencao({ dados }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();

  const executar = (acao: () => Promise<ActionResult<void>>) =>
    iniciar(async () => {
      setErro(undefined);
      try {
        const resultado = await acao();
        if (!resultado.ok) return setErro(resultado.error.message);
        router.refresh();
      } catch (e) {
        console.error("Falha ao gravar os ajustes do cliente", e);
        setErro(mensagemDaFalha(e));
      }
    });

  const { interruptores } = dados;
  return {
    bancoDeHoras: interruptores.bancoDeHoras,
    trabalhoAosDomingos: interruptores.trabalhoAosDomingos,
    sindicatos: sindicatosDoCliente(dados.convencoes),
    empregados: empregadosDosAjustes(dados),
    editavel: dados.podeEditar,
    pendente,
    erro,
    onBancoDeHoras: (ligado: boolean) =>
      executar(() =>
        definirInterruptoresAction({
          clienteId: dados.clienteId,
          ...interruptores,
          bancoDeHoras: ligado,
        }),
      ),
    onTrabalhoAosDomingos: (ligado: boolean) =>
      executar(() =>
        definirInterruptoresAction({
          clienteId: dados.clienteId,
          ...interruptores,
          trabalhoAosDomingos: ligado,
        }),
      ),
    onSindicato: (empregadoId: string, sindicato: string) =>
      executar(() =>
        definirConvencaoDoEmpregadoAction({ empregadoId, sindicato: sindicato || null }),
      ),
  };
}
