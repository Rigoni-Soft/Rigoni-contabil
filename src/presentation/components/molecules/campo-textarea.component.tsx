import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";
import { descricaoDoCampo } from "@/presentation/lib/descricao-do-campo";
import { cn } from "@/presentation/lib/utils";

type CampoTextareaProps = React.ComponentProps<"textarea"> & {
  id: string;
  rotulo: string;
  rotuloOculto?: boolean;
  containerClassName?: string;
  erro?: string;
};

export function CampoTextarea({
  id,
  rotulo,
  rotuloOculto = false,
  containerClassName,
  className,
  erro,
  ...props
}: CampoTextareaProps) {
  return (
    <Caixa className={cn("min-w-0 flex-1", !rotuloOculto && "space-y-1", containerClassName)}>
      <Label htmlFor={id} className={cn("text-xs", rotuloOculto && "sr-only")}>
        {rotulo}
      </Label>
      <Textarea
        id={id}
        className={className}
        aria-invalid={!!erro}
        {...props}
        aria-describedby={descricaoDoCampo(props["aria-describedby"], erro && `${id}-mensagem`)}
      />
      {erro && <FieldError id={`${id}-mensagem`}>{erro}</FieldError>}
    </Caixa>
  );
}
