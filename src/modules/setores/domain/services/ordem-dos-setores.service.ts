import type { Setor } from "@/modules/setores/domain/entities/setor.entity";

const COLATOR = new Intl.Collator("pt-BR", { sensitivity: "base" });

export function ordenarSetoresPorNome<T extends Pick<Setor, "nome">>(setores: readonly T[]): T[] {
  return [...setores].sort((a, b) => COLATOR.compare(a.nome, b.nome));
}
