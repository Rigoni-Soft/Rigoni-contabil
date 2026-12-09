import { useEffect, useState } from "react";

import type { CadastroOperacionalClienteDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import { carregarCadastroOperacionalAction } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.actions";
import { useBuscarClientes } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.queries";
import { podeAtribuirResponsavel, podeEditarCadastroOperacional } from "@/shared/kernel/papeis";
import { ESPERA_DO_TERMO_DE_BUSCA_MS } from "@/shared/kernel/texto";


export type EntradaDaBusca = {
  papel: string;
  setor: string;
  setorEhRecepcao: boolean;
  apenasSnMei?: boolean;
};

export function useBuscarCliente({
  papel,
  setor,
  setorEhRecepcao,
  apenasSnMei = false,
}: EntradaDaBusca) {
  const [termo, setTermo] = useState("");
  const [termoDebounced, setTermoDebounced] = useState("");
  const [clienteSelecionado, setClienteSelecionado] =
    useState<CadastroOperacionalClienteDto | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setTermoDebounced(termo.trim()), ESPERA_DO_TERMO_DE_BUSCA_MS);
    return () => clearTimeout(timer);
  }, [termo]);

  const query = useBuscarClientes(termoDebounced, apenasSnMei);

  const selecionarCliente = async (id: string) => {
    const resultado = await carregarCadastroOperacionalAction(id);
    setClienteSelecionado(resultado.ok ? resultado.data : null);
    setTermo("");
    setTermoDebounced("");
  };

  const fecharPainel = () => setClienteSelecionado(null);

  return {
    termo,
    setTermo,
    buscando: query.isFetching,
    sugestoesVisiveis: query.data ?? [],
    clienteSelecionado,
    selecionarCliente,
    fecharPainel,
    readOnly: !podeEditarCadastroOperacional(papel, setor),
    podeAtribuirResponsavel: podeAtribuirResponsavel(papel, setor, setorEhRecepcao),
  };
}
