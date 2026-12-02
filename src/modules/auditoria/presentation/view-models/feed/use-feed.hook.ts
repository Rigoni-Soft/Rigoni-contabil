import { useMemo, useState } from "react";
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

const AVISO_ATOR_PENDENTE = "Escolha um usuário da lista.";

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
  const rotulosDeSetor = useMemo(
    () => Object.fromEntries(setores.map(({ slug, nome }) => [slug, nome])),
    [setores],
  );
  const [filtroAplicado, setFiltroAplicado] = useState<FiltroFeedValues>({});

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FiltroFeedValues>({ resolver: zodResolver(filtroFeedSchema) });

  const {
    campo: campoDeAtor,
    limpar: limparAtor,
    focar: focarAtor,
    pendente: atorPendente,
  } = useCampoDeAtor({
    definirAtor: (id) => setValue("ator", id),
    limparAviso: () => clearErrors("ator"),
    rotulosDeSetor,
  });

  const query = useFeedAuditoria(filtroAplicado, initialData);

  const registros = useMemo(
    () => (query.data ?? []).map((registro) => registroAcaoParaView(registro, rotulosDeSetor)),
    [query.data, rotulosDeSetor],
  );

  const aoSubmeter = handleSubmit((valores) => {
    if (atorPendente) {
      setError("ator", { message: AVISO_ATOR_PENDENTE });
      focarAtor();
      return;
    }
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
    registros,
    carregando: query.isFetching,
    erro: query.isError ? (query.error as Error).message : undefined,
  };
}
