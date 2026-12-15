import { Plus } from "lucide-react";

import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export function AcaoDeNovaFicha() {
  return (
    <LinkDeAcao href={`${ROTA_FICHAS}/nova`} variant="ghost" size="sm">
      <Plus aria-hidden="true" />
      Novo formulário de abertura
    </LinkDeAcao>
  );
}
