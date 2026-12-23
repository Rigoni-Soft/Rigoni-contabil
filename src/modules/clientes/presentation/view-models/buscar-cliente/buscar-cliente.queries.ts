import { useQuery } from "@tanstack/react-query";

import type { ClienteDaBuscaDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import { buscarClientesAction } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.actions";
import { TAMANHO_MINIMO_TERMO } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.schema";

export const buscarClientesKeys = {
  todas: ["clientes", "buscar"] as const,
  lista: (termo: string, apenasSnMei: boolean, inativos: boolean) =>
    [...buscarClientesKeys.todas, termo, apenasSnMei, inativos] as const,
};

export function useBuscarClientes(termo: string, apenasSnMei: boolean, inativos: boolean) {
  return useQuery<ClienteDaBuscaDto[]>({
    queryKey: buscarClientesKeys.lista(termo, apenasSnMei, inativos),
    queryFn: async () => {
      const resultado = await buscarClientesAction({ termo, apenasSnMei, inativos });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    enabled: termo.length >= TAMANHO_MINIMO_TERMO,
    staleTime: 30_000,
    networkMode: "always",
  });
}
