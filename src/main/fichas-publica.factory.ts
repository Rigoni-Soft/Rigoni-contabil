import "server-only";

import { CRON_SECRET } from "@/env";

import { createSupabaseAdmin } from "@/main/supabase-admin.factory";
import type { AutenticacaoJobPort } from "@/modules/atendimento/application/ports/out/autenticacao-job.provider";
import { BearerAutenticacaoJobGateway } from "@/modules/atendimento/infra/gateways/bearer-autenticacao-job.gateway";
import { Buscar } from "@/modules/busca/application/use-cases/buscar.use-case";
import type { AbrirLinkDoProspectPort } from "@/modules/fichas/application/ports/in/abrir-link-do-prospect.provider";
import type { AnexarPeloLinkPort } from "@/modules/fichas/application/ports/in/anexar-pelo-link.provider";
import type { BuscarAtividadeDoProspectPort } from "@/modules/fichas/application/ports/in/buscar-atividade-do-prospect.provider";
import type { CancelarFichasAbandonadasPort } from "@/modules/fichas/application/ports/in/cancelar-fichas-abandonadas.provider";
import type { PreencherPeloLinkPort } from "@/modules/fichas/application/ports/in/preencher-pelo-link.provider";
import { AbrirLinkDoProspect } from "@/modules/fichas/application/use-cases/abrir-link-do-prospect.use-case";
import { AnexarPeloLink } from "@/modules/fichas/application/use-cases/anexar-pelo-link.use-case";
import { BuscarAtividadeDoProspect } from "@/modules/fichas/application/use-cases/buscar-atividade-do-prospect.use-case";
import { CancelarFichasAbandonadas } from "@/modules/fichas/application/use-cases/cancelar-fichas-abandonadas.use-case";
import { PreencherPeloLink } from "@/modules/fichas/application/use-cases/preencher-pelo-link.use-case";
import { NotificadorNuloGateway } from "@/modules/fichas/infra/gateways/notificador-nulo.gateway";
import { SupabaseArquivoDaFichaStorageGateway } from "@/modules/fichas/infra/gateways/supabase-arquivo-da-ficha-storage.gateway";
import { SupabaseAtividadesFonteDeBusca } from "@/modules/fichas/infra/gateways/supabase-atividades-fonte-de-busca.gateway";
import { SupabaseAtividadeRepository } from "@/modules/fichas/infra/repositories/atividade.repository";
import { SupabaseProspectRepository } from "@/modules/fichas/infra/repositories/prospect.repository";

export function makeAbrirLinkDoProspect(): AbrirLinkDoProspectPort {
  return new AbrirLinkDoProspect(new SupabaseProspectRepository(createSupabaseAdmin()));
}

export function makeBuscarAtividadeDoProspect(): BuscarAtividadeDoProspectPort {
  return new BuscarAtividadeDoProspect(
    makeAbrirLinkDoProspect(),
    new Buscar([new SupabaseAtividadesFonteDeBusca(createSupabaseAdmin())]),
  );
}

export function makePreencherPeloLink(): PreencherPeloLinkPort {
  const supabase = createSupabaseAdmin();
  return new PreencherPeloLink(
    new SupabaseProspectRepository(supabase),
    new SupabaseAtividadeRepository(supabase),
    new NotificadorNuloGateway(),
  );
}

export function makeAnexarPeloLink(): AnexarPeloLinkPort {
  const supabase = createSupabaseAdmin();
  return new AnexarPeloLink(
    new SupabaseProspectRepository(supabase),
    new SupabaseArquivoDaFichaStorageGateway(supabase),
  );
}

export function makeCancelarFichasAbandonadas(): CancelarFichasAbandonadasPort {
  return new CancelarFichasAbandonadas(new SupabaseProspectRepository(createSupabaseAdmin()));
}

export function makeAutenticacaoJobDasFichas(): AutenticacaoJobPort {
  return new BearerAutenticacaoJobGateway(CRON_SECRET);
}
