import type { AtividadeDoPasso } from "@/presentation/components/molecules/resultado-de-atividade.component";
import type { FichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ItemDaBusca } from "@/shared/kernel/busca";
import { formatarCnae } from "@/shared/kernel/cnae";

export type { AtividadeDoPasso };

const REGIMES_DA_ATIVIDADE: Record<string, string> = {
  simples_nacional: "Simples Nacional",
  fora_do_simples: "Fora do Simples",
};
const rotuloDoRegime = (regime: string) => REGIMES_DA_ATIVIDADE[regime] ?? regime;

export type AtividadeSalva = {
  cnae: string;
  descricao: string;
  regimePossivel: string;
  anexos: string[];
  elegivelFatorR: boolean;
  principal: boolean;
};

export function atividadeDoResultado(item: ItemDaBusca): AtividadeDoPasso {
  const anexos = item.dados?.anexos ?? "";
  return {
    cnae: item.id,
    cnaeFormatado: item.subtitulo ?? formatarCnae(item.id),
    descricao: item.titulo,
    regime: rotuloDoRegime(item.dados?.regime ?? ""),
    anexos: anexos === "" ? [] : anexos.split(","),
    fatorR: item.dados?.fatorR === "true",
  };
}

export function atividadeSalva(salva: AtividadeSalva): AtividadeDoPasso {
  return {
    cnae: salva.cnae,
    cnaeFormatado: formatarCnae(salva.cnae),
    descricao: salva.descricao,
    regime: rotuloDoRegime(salva.regimePossivel),
    anexos: salva.anexos,
    fatorR: salva.elegivelFatorR,
    principal: salva.principal,
  };
}

export function atividadesDoPassoSalvo(passos: FichaDto["passos"]): AtividadeDoPasso[] {
  const lista = passos.atividade?.atividades;
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((item): item is AtividadeSalva => typeof item === "object" && item !== null)
    .map(atividadeSalva);
}
