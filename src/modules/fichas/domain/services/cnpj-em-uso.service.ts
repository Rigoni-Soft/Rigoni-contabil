import { ValidationError } from "@/shared/errors/validation.error";

/** `id` só vem a quem pode ver o registro: o banco o omite do resto. */
export type LocalDoCnpj =
  { tipo: "cliente"; id?: string; ativo: boolean } | { tipo: "ficha"; id?: string };

export const MENSAGEM_DO_CLIENTE_INATIVO =
  "Este CNPJ é de um Cliente inativo. Para reativá-lo, abra uma Ficha de alteração no Cliente.";

export function recusaDoCnpjEmUso(onde: LocalDoCnpj | null): ValidationError | null {
  if (!onde) return null;
  if (onde.tipo === "ficha") {
    return new ValidationError(
      "Já existe um formulário em andamento com este CNPJ.",
      onde.id ? { fichaId: [onde.id] } : undefined,
    );
  }
  return new ValidationError(
    onde.ativo ? "Já existe um Cliente com este CNPJ." : MENSAGEM_DO_CLIENTE_INATIVO,
    onde.id ? { clienteId: [onde.id] } : undefined,
  );
}
