import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  LinhaDeLista,
  SELO_DE_LINHA,
} from "@/presentation/components/molecules/linha-de-lista.component";
import { cn } from "@/presentation/lib/utils";

export type LinhaDeFichaProps = {
  href: string;
  nome: string;
  tipo: string;
  estado: string;
  atualizadaEm?: string;
};

export function LinhaDeFicha({ href, nome, tipo, estado, atualizadaEm }: LinhaDeFichaProps) {
  return (
    <LinhaDeLista
      href={href}
      nome={nome}
      apoio={atualizadaEm ? `${tipo} · atualizada em ${atualizadaEm}` : tipo}
      acao="Abrir"
      selos={
        <Texto
          variante="nota"
          como="span"
          className={cn(SELO_DE_LINHA, "border-border text-foreground")}
        >
          {estado}
        </Texto>
      }
    />
  );
}
