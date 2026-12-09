import { Plus } from "lucide-react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Button } from "@/presentation/components/ui/button";

type AcaoDeNovaFichaProps = {
  pendente: boolean;
  erro?: string;
  aoCriar: () => void;
};

export function AcaoDeNovaFicha({ pendente, erro, aoCriar }: AcaoDeNovaFichaProps) {
  return (
    <Pilha espaco={1}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-disabled={pendente || undefined}
        aria-busy={pendente || undefined}
        onClick={() => {
          if (!pendente) aoCriar();
        }}
      >
        <Plus aria-hidden="true" />
        {pendente ? "Criando…" : "Nova Ficha de abertura"}
      </Button>
      {erro && <AvisoDeStatus tipo="erro" texto={erro} />}
    </Pilha>
  );
}
