import { ehDoAdm } from "@/shared/kernel/papeis";

export function podeGerirSetores({ papel, setor }: { papel: string; setor: string }): boolean {
  return ehDoAdm(papel, setor);
}
