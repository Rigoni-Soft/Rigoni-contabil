import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { RequiredMark } from "@/presentation/components/atoms/required-mark.component";
import { Label } from "@/presentation/components/ui/label";
import { Select } from "@/presentation/components/ui/select";
import { descricaoDoCampo } from "@/presentation/lib/descricao-do-campo";
import { cn } from "@/presentation/lib/utils";

type CampoSelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  rotulo: string;
  obrigatorio?: boolean;
  erro?: string;
};

export function CampoSelect({
  id,
  rotulo,
  obrigatorio,
  erro,
  className,
  children,
  ...props
}: CampoSelectProps) {
  return (
    <Pilha espaco={1} className="min-w-0 flex-1">
      <Label htmlFor={id} className="text-xs">
        {rotulo}
        {obrigatorio && <RequiredMark />}
      </Label>
      <Select
        id={id}
        className={cn("h-10 pointer-coarse:h-11", className)}
        aria-required={obrigatorio ? "true" : undefined}
        aria-invalid={!!erro}
        {...props}
        aria-describedby={descricaoDoCampo(props["aria-describedby"], erro && `${id}-mensagem`)}
      >
        {children}
      </Select>
      {erro && <FieldError id={`${id}-mensagem`}>{erro}</FieldError>}
    </Pilha>
  );
}
