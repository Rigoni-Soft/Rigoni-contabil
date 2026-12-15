import { Check, Plus } from "lucide-react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Button } from "@/presentation/components/ui/button";

type ConfirmacaoDeCadastroProps = {
  mensagem: React.ReactNode;
  children?: React.ReactNode;
  onCadastrarNovo: () => void;
};

export function ConfirmacaoDeCadastro({
  mensagem,
  children,
  onCadastrarNovo,
}: ConfirmacaoDeCadastroProps) {
  return (
    <Caixa className="mx-auto flex max-w-md flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <AvisoDeStatus tipo="sucesso" texto={mensagem} className="items-center text-sm" />
      {children}
      <Caixa className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" onClick={onCadastrarNovo} className="sm:flex-1">
          <Plus aria-hidden="true" />
          Cadastrar outro
        </Button>
        <LinkDeAcao href="/" className="sm:flex-1">
          <Check aria-hidden="true" />
          Finalizar
        </LinkDeAcao>
      </Caixa>
    </Caixa>
  );
}
