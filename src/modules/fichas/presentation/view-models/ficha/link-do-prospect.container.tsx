"use client";

import { LinkDoProspect } from "@/presentation/components/organisms/link-do-prospect.component";
import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { useLinkDoProspect } from "./use-link-do-prospect.hook";

export function LinkDoProspectContainer({ inicial }: { inicial?: LinkDaFichaDto | null }) {
  const { visivel, ...link } = useLinkDoProspect(inicial);
  return visivel ? <LinkDoProspect {...link} /> : null;
}
