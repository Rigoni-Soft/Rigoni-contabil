import { Check, Circle } from "lucide-react";

import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

type IndicadorDePendenciaProps = {
  pendente: boolean;
  className?: string;
};

export function IndicadorDePendencia({ pendente, className }: IndicadorDePendenciaProps) {
  const Icone = pendente ? Circle : Check;
  return (
    <>
      <Icone
        aria-hidden="true"
        className={cn("size-4 shrink-0", pendente ? "text-destructive" : "text-primary", className)}
      />
      <Texto variante="somenteLeitor" como="span">
        {pendente ? "Falta preencher" : "Sem pendência"}
      </Texto>
    </>
  );
}
