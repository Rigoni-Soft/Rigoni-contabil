export type OrigemDoClienteDto = {
  origem: "abertura" | "transferencia";
  escritorioAntigo: string | null;
  dataInicioResponsabilidade: string | null;
  dataFimResponsabilidade: string | null;
};
