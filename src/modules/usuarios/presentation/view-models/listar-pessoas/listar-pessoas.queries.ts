import type { FiltroDePessoas } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.schema";

export const pessoasKeys = {
  todas: ["usuarios", "pessoas"] as const,
  lista: (filtro: FiltroDePessoas) => [...pessoasKeys.todas, filtro] as const,
};
