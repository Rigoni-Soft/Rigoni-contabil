import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import { registroAcaoParaView } from "@/modules/auditoria/presentation/view-models/feed/feed.presenter";
import { useFeedAuditoria } from "@/modules/auditoria/presentation/view-models/feed/feed.queries";
import {
  filtroFeedSchema,
  type FiltroFeedValues,
} from "@/modules/auditoria/presentation/view-models/feed/feed.schema";
import { useCampoDeAtor } from "@/modules/auditoria/presentation/view-models/feed/use-campo-de-ator.hook";

const FILTRO_VAZIO: FiltroFeedValues = {
  setor: "",
  ator: "",
  acao: "",
  alvo: "",
  resultado: "",
  dataInicio: "",
  dataFim: "",
};

function removerCamposVazios(valores: FiltroFeedValues): FiltroFeedValues {
  return Object.fromEntries(
    Object.entries(valores).filter(([, v]) => v !== "" && v !== undefined),
  ) as FiltroFeedValues;
}

export function useFeed(
  initialData: RegistroDoFeedDto[],
  setores: { slug: string; nome: string }[],
) {
  const rotulosDeSetor = Object.fromEntries(setores.map(({ slug, nome }) => [slug, nome]));
  const [filtroAplicado, setFiltroAplicado] = useState<FiltroFeedValues>({});

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FiltroFeedValues>({ resolver: zodResolver(filtroFeedSchema) });

  const { campo: campoDeAtor, limpar: limparAtor } = useCampoDeAtor(
    (id) => setValue("ator", id),
    rotulosDeSetor,
  );

  const query = useFeedAuditoria(filtroAplicado, initialData);

  const aoSubmeter = handleSubmit((valores) => {
    setFiltroAplicado(removerCamposVazios(valores));
  });

  const aoLimpar = () => {
    reset(FILTRO_VAZIO);
    limparAtor();
    setFiltroAplicado({});
  };

  return {
    register,
    campoDeAtor,
    errors,
    aoSubmeter,
    aoLimpar,
    registros: (query.data ?? []).map((registro) => registroAcaoParaView(registro, rotulosDeSetor)),
    carregando: query.isFetching,
    erro: query.isError ? (query.error as Error).message : undefined,
  };
}
