import Link from "next/link";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { NotaDeObrigatorio } from "@/presentation/components/atoms/nota-de-obrigatorio.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeCnpj } from "@/presentation/components/molecules/campo-de-cnpj.component";
import { Button } from "@/presentation/components/ui/button";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export type AtalhoDoCnpj = { href: string; rotulo: string };

type NovaTransferenciaProps = {
  cnpj: string;
  aoMudarCnpj: (cnpjMascarado: string) => void;
  aoAbrir: () => void;
  abrindo: boolean;
  erro?: string;
  atalho?: AtalhoDoCnpj;
};

export function NovaTransferencia({
  cnpj,
  aoMudarCnpj,
  aoAbrir,
  abrindo,
  erro,
  atalho,
}: NovaTransferenciaProps) {
  return (
    <Pilha
      como="form"
      espaco="formulario"
      className={MOLDURA_DO_CARTAO}
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        if (!abrindo) aoAbrir();
      }}
    >
      <NotaDeObrigatorio />
      <Pilha espaco={1}>
        <Texto como="h2" variante="subtela">
          Empresa que vem de outro escritório
        </Texto>
        <Texto variante="apoio">
          Informe o CNPJ. Os dados públicos dele entram no formulário como sugestão, e você confere
          e corrige.
        </Texto>
      </Pilha>
      <CampoDeCnpj
        id="transferencia-cnpj"
        obrigatorio
        autoFocus
        value={cnpj}
        onChange={aoMudarCnpj}
        erro={erro}
        className="max-w-xs"
      />
      {atalho && (
        <Link
          href={atalho.href}
          className="w-fit text-sm text-primary underline-offset-4 hover:underline"
        >
          {atalho.rotulo}
        </Link>
      )}
      <Button
        type="submit"
        className="w-fit"
        aria-disabled={abrindo || undefined}
        aria-busy={abrindo || undefined}
      >
        {abrindo ? "Abrindo…" : "Abrir formulário"}
      </Button>
    </Pilha>
  );
}
