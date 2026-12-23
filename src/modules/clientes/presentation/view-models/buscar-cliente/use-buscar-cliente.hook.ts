import { useState } from "react";

import { useTermoDeBuscaAdiado } from "@/presentation/view-models/busca/use-termo-de-busca-adiado.hook";
import type { CadastroOperacionalClienteDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import { carregarCadastroOperacionalAction } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.actions";
import { useBuscarClientes } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.queries";
import { podeAtribuirResponsavel, podeEditarCadastroOperacional } from "@/shared/kernel/papeis";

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
  const [inativos, setInativos] = useState(false);
  const termoDebounced = useTermoDeBuscaAdiado(termo);
  const [clienteSelecionado, setClienteSelecionado] =
    useState<CadastroOperacionalClienteDto | null>(null);

  const query = useBuscarClientes(termoDebounced, apenasSnMei, inativos);
  const [abrindo, setAbrindo] = useState(false);
  const [falhouAoAbrir, setFalhouAoAbrir] = useState(false);

  const selecionarCliente = async (id: string) => {
    setAbrindo(true);
    setFalhouAoAbrir(false);
    const resultado = await carregarCadastroOperacionalAction(id).catch(() => null);
    setAbrindo(false);
    const cadastro = resultado?.ok ? resultado.data : null;
    if (!cadastro) return setFalhouAoAbrir(true);
    setClienteSelecionado(cadastro);
    setTermo("");
  };

  const aoMudarTermo = (novo: string) => {
    setFalhouAoAbrir(false);
    setTermo(novo);
  };

  const fecharPainel = () => setClienteSelecionado(null);

  return {
    termo,
    setTermo: aoMudarTermo,
    inativos,
    setInativos,
    buscando: query.isFetching,
    erroDaBusca: query.isError && !query.isFetching,
    semResultado: query.isSuccess && !query.isFetching && query.data.length === 0,
    abrindo,
    falhouAoAbrir,
    sugestoesVisiveis: query.data ?? [],
    clienteSelecionado,
    selecionarCliente,
    fecharPainel,
    readOnly: !podeEditarCadastroOperacional(papel, setor),
    podeAtribuirResponsavel: podeAtribuirResponsavel(papel, setor, setorEhRecepcao),
  };
}
