import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

type EtiquetaProps = {
  children: React.ReactNode;
  className?: string;
};

export function Etiqueta({ children, className }: EtiquetaProps) {
  return (
    <Texto
      como="span"
      variante="nota"
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </Texto>
  );
}
