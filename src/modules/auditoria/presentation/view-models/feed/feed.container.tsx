"use client";

import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { AuditoriaFeedFiltro } from "@/presentation/components/organisms/auditoria-feed-filtro.component";
import { AuditoriaFeed } from "@/presentation/components/organisms/auditoria-feed.component";
import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import { useFeed } from "@/modules/auditoria/presentation/view-models/feed/use-feed.hook";

export function FeedContainer({
  initialData,
  setores,
}: {
  initialData: RegistroDoFeedDto[];
  setores: { slug: string; nome: string }[];
}) {
  const { register, campoDeAtor, errors, aoSubmeter, aoLimpar, registros, carregando, erro } =
    useFeed(initialData, setores);

  return (
    <>
      <AuditoriaFeedFiltro
        setores={setores}
        campoDeAtor={campoDeAtor}
        register={register}
        errors={errors}
        onSubmit={aoSubmeter}
        onLimpar={aoLimpar}
      />
      {erro && (
        <Caixa className="mb-4">
          <FieldError>{erro}</FieldError>
        </Caixa>
      )}
      <Caixa aria-busy={carregando} className={carregando ? "opacity-60" : undefined}>
        <AuditoriaFeed registros={registros} />
      </Caixa>
    </>
  );
}
