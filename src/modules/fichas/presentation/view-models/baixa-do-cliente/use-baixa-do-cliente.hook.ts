import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import { hrefDaFicha } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import {
  CAMPOS_VAZIOS_DA_BAIXA,
  errosDosCamposDaBaixa,
  passoDaBaixa,
  TAMANHO_MAXIMO_DO_MOTIVO_DA_BAIXA,
  type CamposDaBaixa,
  type ErrosDosCamposDaBaixa,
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
  const fichaCriada = useRef<string | undefined>(undefined);
  const [campos, setCampos] = useState<CamposDaBaixa>(CAMPOS_VAZIOS_DA_BAIXA);
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [errosDosCampos, setErrosDosCampos] = useState<ErrosDosCamposDaBaixa>({});

  const abrir = async () => {
    const invalidos = errosDosCamposDaBaixa(campos);
    setErrosDosCampos(invalidos);
    if (Object.keys(invalidos).length > 0) return;
    setPendente(true);
    setErro(undefined);
    try {
      if (!fichaCriada.current) {
        const criada = await criar(clienteId);
        if (!criada.ok) {
          setErro(criada.error.message);
          return;
        }
        fichaCriada.current = criada.data.id;
      }
      const gravada = await salvar({ fichaId: fichaCriada.current, dados: passoDaBaixa(campos) });
      if (!gravada.ok) {
        setErro(gravada.error.message);
        return;
      }
      fecharModal(PAINEL_DA_BAIXA);
      router.push(hrefDaFicha(fichaCriada.current));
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
    errosDosCampos,
    aoMudar: (parcial: Partial<CamposDaBaixa>) => {
      setCampos((atuais) => ({ ...atuais, ...parcial }));
      setErrosDosCampos((atuais) => {
        const restantes = { ...atuais };
        for (const campo of Object.keys(parcial)) delete restantes[campo as keyof typeof restantes];
        return restantes;
      });
    },
    aoAbrir: () => {
      setErro(undefined);
      setErrosDosCampos({});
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
