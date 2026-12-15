import type { OrigemDoClienteDto } from "@/modules/clientes/application/dtos/origem-do-cliente.dto";
import { formatarDataIso } from "@/shared/kernel/data-iso";

export type LinhaDaOrigem = { rotulo: string; valor: string };

const NAO_INFORMADO = "Não informado";

const dataOuTraco = (iso: string | null): string => (iso ? formatarDataIso(iso) : NAO_INFORMADO);

export function linhasDaOrigem(origem: OrigemDoClienteDto): LinhaDaOrigem[] {
  if (origem.origem === "abertura") {
    return [
      { rotulo: "Origem", valor: "Abertura pelo escritório" },
      {
        rotulo: "Início da responsabilidade",
        valor: dataOuTraco(origem.dataInicioResponsabilidade),
      },
    ];
  }
  return [
    { rotulo: "Origem", valor: "Transferência de outro escritório" },
    { rotulo: "Escritório antigo", valor: origem.escritorioAntigo ?? NAO_INFORMADO },
    { rotulo: "Início da responsabilidade", valor: dataOuTraco(origem.dataInicioResponsabilidade) },
  ];
}
