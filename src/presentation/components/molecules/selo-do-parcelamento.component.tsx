import { CheckCircle2, Clock, type LucideIcon } from "lucide-react";

import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";

export type SeloDoParcelamento = "quitado" | "enviado" | "pendente";

const SELO: Record<SeloDoParcelamento, { rotulo: string; classes: string; Icone?: LucideIcon }> = {
  quitado: { rotulo: "Quitado", classes: "bg-transparent" },
  enviado: {
    rotulo: "Enviado no mês",
    classes: "border-primary bg-transparent text-primary",
    Icone: CheckCircle2,
  },
  pendente: {
    rotulo: "Pendente no mês",
    classes: "text-foreground",
    Icone: Clock,
  },
};

export function SeloDeParcelamento({ selo }: { selo: SeloDoParcelamento }) {
  const { rotulo, classes, Icone } = SELO[selo];
  return (
    <Etiqueta className={classes}>
      {Icone && <Icone className="size-3" aria-hidden="true" />}
      {rotulo}
    </Etiqueta>
  );
}
