import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { CARACTERES_DO_CNPJ, normalizarCnpj } from "@/shared/kernel/cnpj";

const SEPARADOR = /[./-]/;

type CampoDeCnpjProps = Omit<
  React.ComponentProps<typeof CampoDeTexto>,
  "rotulo" | "placeholder" | "maxLength" | "value" | "onChange" | "onKeyDown"
> & { value: string; onChange: (cnpjMascarado: string) => void };

export function CampoDeCnpj({ value, onChange, ...props }: CampoDeCnpjProps) {
  return (
    <CampoDeTexto
      {...props}
      rotulo="CNPJ"
      placeholder="00.000.000/0000-00"
      value={value}
      onKeyDown={pularSeparadorNoDelete}
      onChange={(evento) => onChange(mascararSemMoverOCursor(evento.target, value))}
    />
  );
}

function pularSeparadorNoDelete(evento: React.KeyboardEvent<HTMLInputElement>): void {
  const { value, selectionStart: inicio, selectionEnd: fim } = evento.currentTarget;
  if (evento.key !== "Delete" || inicio === null || inicio !== fim) return;
  if (!SEPARADOR.test(value.charAt(inicio))) return;
  evento.currentTarget.setSelectionRange(inicio + 1, inicio + 1);
}

function soInseriu(atual: string, cursor: number, anterior: string): boolean {
  const inicioDoInserido = cursor - (atual.length - anterior.length);
  return atual.slice(0, inicioDoInserido) + atual.slice(cursor) === anterior;
}

function mascararSemMoverOCursor(campo: HTMLInputElement, anterior: string): string {
  const cursor = campo.selectionStart ?? campo.value.length;
  const excedeu =
    soInseriu(campo.value, cursor, anterior) &&
    normalizarCnpj(anterior).length === CARACTERES_DO_CNPJ &&
    normalizarCnpj(campo.value).length > CARACTERES_DO_CNPJ;
  const mascarado = excedeu ? anterior : formatarCnpj(campo.value);
  const posicao = excedeu
    ? cursor - (campo.value.length - anterior.length)
    : formatarCnpj(campo.value.slice(0, cursor)).length;
  campo.value = mascarado;
  campo.setSelectionRange(posicao, posicao);
  return mascarado;
}
