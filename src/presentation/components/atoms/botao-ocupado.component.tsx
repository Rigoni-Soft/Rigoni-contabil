import { Button } from "@/presentation/components/ui/button";

type BotaoOcupadoProps = {
  ocupado: boolean;
  aoAcionar: () => void;
  rotulo: string;
  rotuloEmCurso: string;
  variante?: "default" | "outline" | "destructive";
};

export type AcaoOcupavel = { ocupado: boolean; aoAcionar: () => void };

export function BotaoOcupado({
  ocupado,
  aoAcionar,
  rotulo,
  rotuloEmCurso,
  variante = "default",
}: BotaoOcupadoProps) {
  return (
    <Button
      type="button"
      variant={variante}
      aria-disabled={ocupado || undefined}
      aria-busy={ocupado || undefined}
      onClick={ocupado ? undefined : aoAcionar}
    >
      {ocupado ? rotuloEmCurso : rotulo}
    </Button>
  );
}
