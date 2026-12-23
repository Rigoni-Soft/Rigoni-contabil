import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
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

function falhaDaAbertura(abertura: { isError: boolean; error: unknown; data: unknown }) {
  if (abertura.isError) return mensagemDaFalha(abertura.error);
  if (abertura.data === null) return "Não foi possível abrir o cliente. Tente novamente.";
  return undefined;
}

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
  const abertura = useMutation({
    mutationFn: async (id: string) => {
      const resultado = await carregarCadastroOperacionalAction(id);
      if (resultado.ok) return resultado.data;
      console.error(resultado.error);
      return null;
    },
    onError: (erro) => console.error(erro),
    networkMode: "always",
  });

  useEffect(() => {
    if (query.error) console.error(query.error);
  }, [query.error]);

  const respostaDoTermoAtual = termo.trim() === termoDebounced && !query.isFetching;

  const selecionarCliente = (id: string) =>
    abertura.mutate(id, {
      onSuccess: (cadastro) => {
        if (!cadastro) return;
        setClienteSelecionado(cadastro);
        setTermo("");
      },
    });

  const aoMudarTermo = (novo: string) => {
    abertura.reset();
    setTermo(novo);
  };

  const aoMudarInativos = (novo: boolean) => {
    abertura.reset();
    setInativos(novo);
  };

  const fecharPainel = () => setClienteSelecionado(null);

  return {
    termo,
    setTermo: aoMudarTermo,
    inativos,
    setInativos: aoMudarInativos,
    buscando: query.isFetching,
    falhaDaBusca:
      respostaDoTermoAtual && query.isError
        ? `Não foi possível buscar os clientes. ${mensagemDaFalha(query.error)}`
        : undefined,
    semResultado: respostaDoTermoAtual && query.isSuccess && query.data.length === 0,
    tentarBuscarDeNovo: () => void query.refetch(),
    abrindo: abertura.isPending,
    falhaAoAbrir: falhaDaAbertura(abertura),
    sugestoesVisiveis: query.data ?? [],
    clienteSelecionado,
    selecionarCliente,
    fecharPainel,
    readOnly: !podeEditarCadastroOperacional(papel, setor),
    podeAtribuirResponsavel: podeAtribuirResponsavel(papel, setor, setorEhRecepcao),
  };
}
