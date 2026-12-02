import { SETOR_ADM } from "@/shared/kernel/setores";

// Criar, renomear, remover, reativar e designar a recepção têm a mesma regra (ADR 0014); o banco a
// repete em `sou_do_adm()`.
export function podeGerirSetores({ papel, setor }: { papel: string; setor: string }): boolean {
  return setor === SETOR_ADM && (papel === "lider_setor" || papel === "funcionario");
}
