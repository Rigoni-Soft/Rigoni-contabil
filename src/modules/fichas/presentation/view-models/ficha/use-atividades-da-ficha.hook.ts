import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { useTermoDeBuscaAdiado } from "@/presentation/view-models/busca/use-termo-de-busca-adiado.hook";
import type { FichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  atribuirAtividadeAction,
  buscarAtividadesAction,
  removerAtividadeAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

import {
  atividadeDoResultado,
  atividadeSalva,
  atividadesDoPassoSalvo,
  type AtividadeDoPasso,
} from "./atividades.presenter";
import { fichaKeys } from "./ficha.queries";

const ERRO_AO_BUSCAR = "Não foi possível buscar atividades. Tente novamente.";
const ERRO_AO_SALVAR = "Não foi possível salvar a atividade. Tente novamente.";

type EntradaDoHook = {
  passos: FichaDto["passos"];
  garantirFicha: () => Promise<string | null>;
};

export function useAtividadesDaFicha({ passos, garantirFicha }: EntradaDoHook) {
  const [termo, setTermo] = useState("");
  const termoAdiado = useTermoDeBuscaAdiado(termo);
  const [escolhidas, setEscolhidas] = useState<AtividadeDoPasso[]>(() =>
    atividadesDoPassoSalvo(passos),
  );
  const [ocupado, setOcupado] = useState(false);
  const assinatura = JSON.stringify(passos.atividade ?? {});
  const [passoLido, setPassoLido] = useState(assinatura);
  if (assinatura !== passoLido) {
    setPassoLido(assinatura);
    setEscolhidas(atividadesDoPassoSalvo(passos));
  }
  const [erro, setErro] = useState<string | undefined>();

  const busca = useQuery<AtividadeDoPasso[]>({
    queryKey: fichaKeys.atividades(termoAdiado),
    queryFn: async () => {
      const resultado = await buscarAtividadesAction({ termo: termoAdiado });
      if (!resultado.ok) throw new Error(resultado.error.message || ERRO_AO_BUSCAR);
      return (resultado.data[0]?.itens ?? []).map(atividadeDoResultado);
    },
    enabled: termoAdiado.length >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA,
    staleTime: 30_000,
  });

  const aplicar = async (
    chamar: (fichaId: string) => ReturnType<typeof atribuirAtividadeAction>,
  ) => {
    setErro(undefined);
    setOcupado(true);
    try {
      const fichaId = await garantirFicha();
      if (!fichaId) return;
      const resultado = await chamar(fichaId);
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_AO_SALVAR);
        return;
      }
      setEscolhidas(resultado.data.atividades.map(atividadeSalva));
    } catch (falha) {
      console.error("Falha ao salvar a atividade da Ficha", falha);
      setErro(ERRO_AO_SALVAR);
    } finally {
      setOcupado(false);
    }
  };

  const definir = (cnae: string, principal: boolean) =>
    aplicar((fichaId) => atribuirAtividadeAction({ fichaId, cnae, principal }));

  return {
    termo,
    aoMudarTermo: setTermo,
    aoFecharBusca: () => setTermo(""),
    buscando: busca.isFetching,
    resultados: termoAdiado.length >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA ? (busca.data ?? []) : [],
    escolhidas,
    ocupado,
    erro: erro ?? (busca.isError ? ERRO_AO_BUSCAR : undefined),
    aoDefinirPrincipal: (cnae: string) => void definir(cnae, true),
    aoAdicionarSecundaria: (cnae: string) => void definir(cnae, false),
    aoRemover: (cnae: string) =>
      void aplicar((fichaId) => removerAtividadeAction({ fichaId, cnae })),
  };
}
