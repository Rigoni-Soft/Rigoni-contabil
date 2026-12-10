import { CheckCircle2, Clock, Send } from "lucide-react";

import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";

const ESTADOS = {
  enviada: {
    Icone: Send,
    texto: "Enviada",
    classes: "border-primary bg-primary text-primary-foreground",
  },
  confirmada: {
    Icone: CheckCircle2,
    texto: "Liberada ao envio",
    classes: "border-primary bg-transparent text-primary",
  },
  a_confirmar: {
    Icone: Clock,
    texto: "A confirmar",
    classes: "text-foreground",
  },
} as const;

export function SeloDaGuia({ confirmada, enviada }: { confirmada: boolean; enviada?: boolean }) {
  const { Icone, texto, classes } =
    ESTADOS[enviada ? "enviada" : confirmada ? "confirmada" : "a_confirmar"];
  return (
    <Etiqueta className={`text-sm ${classes}`}>
      <Icone className="size-3.5" aria-hidden="true" />
      {texto}
    </Etiqueta>
  );
}
