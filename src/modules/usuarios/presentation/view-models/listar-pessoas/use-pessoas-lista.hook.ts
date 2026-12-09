import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { PessoaListadaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import { listarPessoasAction } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.actions";
import { pessoasKeys } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.queries";
import type { FiltroDePessoas } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.schema";
import { ESPERA_DO_TERMO_DE_BUSCA_MS } from "@/shared/kernel/texto";

const ERRO_DA_LISTA = "Não foi possível carregar as pessoas. Tente novamente.";

export function usePessoasLista(iniciais: PessoaListadaDto[]) {
  const [termo, aoMudarTermo] = useState("");
  const [termoDebounced, setTermoDebounced] = useState("");
  const [setor, aoMudarSetor] = useState("");
  const [situacao, aoMudarSituacao] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTermoDebounced(termo.trim()), ESPERA_DO_TERMO_DE_BUSCA_MS);
    return () => clearTimeout(timer);
  }, [termo]);

  const filtro = {
    termo: termoDebounced || undefined,
    setor: setor || undefined,
    situacao: situacao || undefined,
  } as FiltroDePessoas;
  const semFiltro = !filtro.termo && !filtro.setor && !filtro.situacao;

  const consulta = useQuery({
    queryKey: pessoasKeys.lista(filtro),
    queryFn: async () => {
      const resultado = await listarPessoasAction(filtro);
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    initialData: semFiltro ? iniciais : undefined,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  return {
    pessoas: consulta.data ?? [],
    termo,
    setor,
    situacao,
    aoMudarTermo,
    aoMudarSetor,
    aoMudarSituacao,
    buscando: consulta.isFetching && (consulta.isPlaceholderData || !consulta.data),
    erro: consulta.isError ? ERRO_DA_LISTA : undefined,
  };
}
