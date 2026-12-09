import { Plus } from "lucide-react";

import { Linha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";
import { ROTA_ADM } from "@/shared/kernel/setores";

type AdministrativoPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  titulo: string;
  acao?: { href: string; rotulo: string };
  conteudo: React.ReactNode;
};

export function AdministrativoPage({
  header,
  nav,
  titulo,
  acao,
  conteudo,
}: AdministrativoPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        <>
          <CabecalhoDeTela voltarHref={ROTA_ADM} />
          <Linha alinhar="centro" justificar="entre" espaco={4} quebra className="mb-6">
            <Texto como="h1" variante="tela">
              {titulo}
            </Texto>
            {acao && (
              <LinkDeAcao href={acao.href} variant="ghost" size="sm">
                <Plus className="size-4" aria-hidden="true" />
                {acao.rotulo}
              </LinkDeAcao>
            )}
          </Linha>
        </>
      }
      conteudo={conteudo}
    />
  );
}
