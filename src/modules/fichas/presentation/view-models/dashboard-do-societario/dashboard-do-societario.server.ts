import "server-only";

import {
  makeListarProvidenciasEmAberto,
  makeObterContagensDoDashboardDoSocietario,
} from "@/main/fichas.factory";
import type { FiltroDeProvidenciasEmAbertoDto } from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import {
  cardsDoDashboard,
  EMPRESAS_POR_PAGINA,
  linhasDeProvidencias,
  paginacaoDaLista,
} from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.presenter";
import { pode } from "@/shared/kernel/acesso-ao-cliente";

type Ator = Parameters<typeof pode>[0];

export async function carregarDashboardDoSocietario(
  ator: Ator,
  filtro: FiltroDeProvidenciasEmAbertoDto | null,
  pagina: number,
) {
  const [contagens, lista] = await Promise.all([
    makeObterContagensDoDashboardDoSocietario().then((caso) => caso.execute()),
    makeListarProvidenciasEmAberto().then((caso) =>
      caso.execute({ filtro, pagina, limite: EMPRESAS_POR_PAGINA }),
    ),
  ]);
  if (!contagens.ok || !lista.ok) return null;
  return {
    cards: cardsDoDashboard(contagens.value, pode(ator, "anuir_cancelamento_da_ficha")),
    empresas: linhasDeProvidencias(lista.value),
    paginacao: paginacaoDaLista(lista.value, filtro),
  };
}
