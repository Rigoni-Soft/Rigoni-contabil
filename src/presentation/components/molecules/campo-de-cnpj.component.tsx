import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { TAMANHO_DO_CNPJ_MASCARADO } from "@/presentation/lib/limites-de-campo";
import { normalizarCnpj } from "@/shared/kernel/cnpj";

type CampoDeCnpjProps = Omit<
  React.ComponentProps<typeof CampoDeTexto>,
  "rotulo" | "placeholder" | "maxLength" | "onChange"
> & { onChange: (cnpjMascarado: string) => void };

export function CampoDeCnpj({ onChange, ...props }: CampoDeCnpjProps) {
  return (
    <CampoDeTexto
      {...props}
      rotulo="CNPJ"
      placeholder="00.000.000/0000-00"
      maxLength={TAMANHO_DO_CNPJ_MASCARADO}
      onChange={(evento) => onChange(mascararSemMoverOCursor(evento.target))}
    />
  );
}

function mascararSemMoverOCursor(campo: HTMLInputElement): string {
  const antes = campo.value.slice(0, campo.selectionStart ?? campo.value.length);
  const uteisAntes = normalizarCnpj(antes).length;
  const mascarado = formatarCnpj(campo.value);
  let posicao = 0;
  while (
    posicao < mascarado.length &&
    normalizarCnpj(mascarado.slice(0, posicao)).length < uteisAntes
  )
    posicao++;
  campo.value = mascarado;
  campo.setSelectionRange(posicao, posicao);
  return mascarado;
}
