export const SITUACOES_DO_CLIENTE = ["ativo", "a_iniciar", "encerrado"] as const;
export type SituacaoDoCliente = (typeof SITUACOES_DO_CLIENTE)[number];

export function rotuloDoSeloDeSituacao(
  situacao: SituacaoDoCliente,
  iniciaEm: string | null,
): string | null {
  if (situacao === "encerrado") return "Inativo";
  if (situacao === "a_iniciar" && iniciaEm) {
    const [, mes, dia] = iniciaEm.split("-");
    return `Inicia em ${dia}/${mes}`;
  }
  return null;
}
