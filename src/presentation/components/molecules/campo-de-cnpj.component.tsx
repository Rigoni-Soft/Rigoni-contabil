import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { TAMANHO_DO_CNPJ_MASCARADO } from "@/presentation/lib/limites-de-campo";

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
      onChange={(evento) => onChange(formatarCnpj(evento.target.value))}
    />
  );
}
