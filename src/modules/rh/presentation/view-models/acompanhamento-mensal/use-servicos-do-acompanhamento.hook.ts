import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import type { ActionResult } from "@/shared/dtos/action-result.dto";

import {
  criarServicoAction,
  desativarServicoAction,
  renomearServicoAction,
} from "./acompanhamento-mensal.actions";

export type Props = { servicos: { id: string; nome: string; sistema: boolean }[] };

export function useServicosDoAcompanhamento({ servicos }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const [desativando, setDesativando] = useState<string>();
  const [novoNome, setNovoNome] = useState("");
  const [edicao, setEdicao] = useState<{ id: string; nome: string }>();

  const executar = (acao: () => Promise<ActionResult<void>>, aoDarCerto: () => void) =>
    iniciar(async () => {
      setErro(undefined);
      try {
        const resultado = await acao();
        if (!resultado.ok) return setErro(resultado.error.message);
        aoDarCerto();
        router.refresh();
      } catch (erro) {
        console.error("Falha ao gravar os serviços do acompanhamento", erro);
        setErro(mensagemDaFalha(erro));
      }
    });
  return {
    servicos,
    novoNome,
    onNovoNome: setNovoNome,
    pendente,
    onCriar: () =>
      executar(
        () => criarServicoAction({ nome: novoNome }),
        () => setNovoNome(""),
      ),
    edicao,
    onEditar: (servicoId: string, nome: string) => setEdicao({ id: servicoId, nome }),
    onNomeEdicao: (nome: string) => edicao && setEdicao({ id: edicao.id, nome }),
    onCancelarEdicao: () => setEdicao(undefined),
    onSalvarEdicao: () =>
      edicao &&
      executar(
        () => renomearServicoAction({ servicoId: edicao.id, nome: edicao.nome }),
        () => setEdicao(undefined),
      ),
    erro,
    desativando,
    onDesativar: setDesativando,
    onCancelarDesativar: () => setDesativando(undefined),
    onConfirmarDesativar: (servicoId: string) =>
      executar(
        () => desativarServicoAction({ servicoId }),
        () => setDesativando(undefined),
      ),
  };
}
