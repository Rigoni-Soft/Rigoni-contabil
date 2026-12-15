import { Plus } from "lucide-react";

import { Linha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export function AcaoDeNovaFicha() {
  return (
    <Linha espaco={2} quebra>
      <LinkDeAcao href={`${ROTA_FICHAS}/nova`} variant="ghost" size="sm">
        <Plus aria-hidden="true" />
        Novo formulário de abertura
      </LinkDeAcao>
      <LinkDeAcao href={`${ROTA_FICHAS}/nova-transferencia`} variant="ghost" size="sm">
        <Plus aria-hidden="true" />
        Novo formulário de transferência
      </LinkDeAcao>
    </Linha>
  );
}
