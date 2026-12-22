import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

export type PrazoDaProvidenciaProps = {
  texto: string;
  vencida: boolean;
};

export function PrazoDaProvidencia({ texto, vencida }: PrazoDaProvidenciaProps) {
  return (
    <Texto
      como="span"
      variante="nota"
      className={cn(
        "tabular-nums",
        vencida && "rounded-sm bg-destructive/10 px-1.5 py-0.5 font-semibold text-destructive",
      )}
    >
      {texto}
    </Texto>
  );
}
