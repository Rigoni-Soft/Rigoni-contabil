import { Texto } from "@/presentation/components/atoms/texto.component";

export function EtiquetaDeEnquadramento({ children }: { children: React.ReactNode }) {
  return (
    <Texto
      como="span"
      variante="nota"
      className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 font-medium text-muted-foreground"
    >
      {children}
    </Texto>
  );
}
