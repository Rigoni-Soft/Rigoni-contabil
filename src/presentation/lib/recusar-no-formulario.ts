import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";

type Recusa = { message: string; fields?: Record<string, string[] | undefined> };

export function recusarNoFormulario<Valores extends FieldValues>(
  { message, fields = {} }: Recusa,
  camposNaTela: readonly (FieldPath<Valores> | "root")[],
  setError: UseFormSetError<Valores>,
  setErroServidor: (mensagem: string) => void,
) {
  const recusados = camposNaTela.filter((campo) => fields[campo]?.[0]);
  if (recusados.length === 0) return setErroServidor(message);
  recusados.forEach((campo, ordem) =>
    setError(campo, { message: fields[campo]?.[0] }, { shouldFocus: ordem === 0 }),
  );
}
