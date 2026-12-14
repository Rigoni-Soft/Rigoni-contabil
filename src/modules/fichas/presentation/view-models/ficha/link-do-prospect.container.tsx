"use client";

import { LinkDoProspect } from "@/presentation/components/organisms/link-do-prospect.component";

import { useLinkDoProspect } from "./use-link-do-prospect.hook";

export function LinkDoProspectContainer() {
  const { visivel, ...link } = useLinkDoProspect();
  return visivel ? <LinkDoProspect {...link} /> : null;
}
