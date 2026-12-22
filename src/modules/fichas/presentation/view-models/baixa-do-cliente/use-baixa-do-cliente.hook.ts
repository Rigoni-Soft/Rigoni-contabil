import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import { hrefDaFicha } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import {
  CAMPOS_VAZIOS_DA_BAIXA,
  erroDaBaixa,
  passoDaBaixa,
  TAMANHO_MAXIMO_DO_MOTIVO_DA_BAIXA,
  type CamposDaBaixa,
} from "./baixa-do-cliente.presenter";
import {
  useCriarFichaDeBaixaMutation,
  useCriarFichaDeReativacaoMutation,
  useSalvarPassoDaBaixaMutation,
} from "./baixa-do-cliente.queries";

export const PAINEL_DA_BAIXA = "abrir-ficha-de-baixa";

export function useAberturaDeBaixa(clienteId: string) {
  const router = useRouter();
  const { mutateAsync: criar } = useCriarFichaDeBaixaMutation();
  const { mutateAsync: salvar } = useSalvarPassoDaBaixaMutation();
  const [campos, setCampos] = useState<CamposDaBaixa>(CAMPOS_VAZIOS_DA_BAIXA);
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  const abrir = async () => {
    const invalido = erroDaBaixa(campos);
    if (invalido) {
      setErro(invalido);
      return;
    }
    setPendente(true);
    setErro(undefined);
    try {
      const criada = await criar(clienteId);
      if (!criada.ok) {
        setErro(criada.error.message);
        return;
      }
      const gravada = await salvar({ fichaId: criada.data.id, dados: passoDaBaixa(campos) });
      if (!gravada.ok) {
        // A Ficha já existe: leva o usuário até ela para completar o que faltou.
        router.push(hrefDaFicha(criada.data.id));
        return;
      }
      fecharModal(PAINEL_DA_BAIXA);
      router.push(hrefDaFicha(criada.data.id));
    } catch (falha) {
      console.error("Falha ao abrir o formulário de baixa", falha);
      setErro(mensagemDaFalha(falha));
    } finally {
      setPendente(false);
    }
  };

  return {
    painelId: PAINEL_DA_BAIXA,
    campos,
    tamanhoDoMotivo: TAMANHO_MAXIMO_DO_MOTIVO_DA_BAIXA,
    pendente,
    erro,
    aoMudar: (parcial: Partial<CamposDaBaixa>) =>
      setCampos((atuais) => ({ ...atuais, ...parcial })),
    aoAbrir: () => {
      setErro(undefined);
      setCampos(CAMPOS_VAZIOS_DA_BAIXA);
      abrirModal(PAINEL_DA_BAIXA);
    },
    aoFechar: () => fecharModal(PAINEL_DA_BAIXA),
    aoConfirmar: () => void abrir(),
  };
}

export function useReativacaoDoCliente(clienteId: string) {
  const router = useRouter();
  const { mutateAsync: criar } = useCriarFichaDeReativacaoMutation();
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  const reativar = async () => {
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
      console.error("Falha ao abrir o formulário de reativação", falha);
      setErro(mensagemDaFalha(falha));
      setAbrindo(false);
    }
  };

  return { abrindo, erro, aoReativar: () => void reativar() };
}
