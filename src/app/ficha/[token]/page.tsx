import type { Metadata } from "next";

import { LinkIndisponivel } from "@/presentation/components/organisms/link-indisponivel.component";
import { RecebidoDoProspect } from "@/presentation/components/organisms/recebido-do-prospect.component";
import { PublicoTemplate } from "@/presentation/components/templates/publico-template.component";
import { ProspectContainer } from "@/modules/fichas/presentation/view-models/prospect/prospect.container";
import { carregarLinkDoProspect } from "@/modules/fichas/presentation/view-models/prospect/prospect.server";

export const metadata: Metadata = {
  title: "Ficha de abertura",
  robots: { index: false, follow: false },
};

// Pública de propósito (PAGINAS_PUBLICAS em scripts/check-troca-senha-guard.mjs): quem preenche não tem conta.
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await carregarLinkDoProspect(token);
  const ficha = link.ok ? link.data : null;

  return (
    <PublicoTemplate marca="Rigoni Contabilidade" titulo="Ficha de abertura da sua empresa">
      {ficha?.situacao === "aberta" ? (
        <ProspectContainer token={token} ficha={ficha} />
      ) : ficha?.situacao === "recebida" ? (
        <RecebidoDoProspect />
      ) : (
        <LinkIndisponivel falhou={!link.ok && link.error.code !== "VALIDATION_ERROR"} />
      )}
    </PublicoTemplate>
  );
}
