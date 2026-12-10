import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  LinhaDeLista,
  SELO_DE_LINHA,
} from "@/presentation/components/molecules/linha-de-lista.component";
import { cn } from "@/presentation/lib/utils";

export type LinhaDeSetorProps = {
  href: string;
  nome: string;
  ativo: boolean;
  recepcao: boolean;
  apoio: string;
};

export function LinhaDeSetor({ href, nome, ativo, recepcao, apoio }: LinhaDeSetorProps) {
  return (
    <LinhaDeLista
      href={href}
      nome={nome}
      apoio={apoio}
      esmaecida={!ativo}
      acao="Ver setor"
      selos={
        <>
          {recepcao && (
            <Texto
              variante="nota"
              como="span"
              className={cn(SELO_DE_LINHA, "border-primary text-primary")}
            >
              Recepção
            </Texto>
          )}
          <Texto
            variante="nota"
            como="span"
            className={cn(
              SELO_DE_LINHA,
              ativo ? "border-border text-foreground" : "border-border bg-muted",
            )}
          >
            {ativo ? "Ativo" : "Inativo"}
          </Texto>
        </>
      }
    />
  );
}
