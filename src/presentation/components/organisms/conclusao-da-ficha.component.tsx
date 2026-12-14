import Link from "next/link";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeCnpj } from "@/presentation/components/molecules/campo-de-cnpj.component";
import { Button } from "@/presentation/components/ui/button";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export type ConclusaoDaFichaProps = {
  cnpj: string;
  aoMudarCnpj: (cnpj: string) => void;
  podeConcluir: boolean;
  concluindo: boolean;
  aoConcluir: () => void;
  aoSairDoCnpj?: () => void;
  erro?: { texto: string; atalho?: { href: string; rotulo: string } };
  falha?: string;
  hrefDoCliente?: string;
  refDoResultado?: React.Ref<HTMLParagraphElement>;
};

const ATALHO = "text-sm underline underline-offset-4 pointer-coarse:py-3";

export function ConclusaoDaFicha({
  cnpj,
  aoMudarCnpj,
  podeConcluir,
  concluindo,
  aoConcluir,
  aoSairDoCnpj,
  erro,
  falha,
  hrefDoCliente,
  refDoResultado,
}: ConclusaoDaFichaProps) {
  if (hrefDoCliente) {
    return (
      <Linha espaco={3} alinhar="centro" quebra className={MOLDURA_DO_CARTAO}>
        <AvisoDeStatus
          ref={refDoResultado}
          tabIndex={-1}
          tipo="sucesso"
          legivel
          texto="Abertura concluída. O Cliente foi criado."
        />
        <Link href={hrefDoCliente} className={ATALHO}>
          Abrir o Cliente
        </Link>
      </Linha>
    );
  }
  return (
    <Pilha
      espaco={3}
      como="form"
      noValidate
      aria-labelledby="conclusao-da-ficha"
      className={MOLDURA_DO_CARTAO}
      onSubmit={(evento: React.FormEvent) => {
        evento.preventDefault();
        if (!podeConcluir) aoSairDoCnpj?.();
        else if (!concluindo) aoConcluir();
      }}
    >
      <Texto como="h2" variante="subtela" id="conclusao-da-ficha">
        Concluir a abertura
      </Texto>
      <Texto variante="apoio">
        Registre o CNPJ emitido. O Cliente nasce com os dados desta Ficha.
      </Texto>
      <CampoDeCnpj
        id="conclusao-cnpj"
        obrigatorio
        value={cnpj}
        onChange={aoMudarCnpj}
        onBlur={aoSairDoCnpj}
        erro={erro?.texto}
        className="sm:max-w-xs"
      />
      {falha && <AvisoDeStatus tipo="erro" legivel texto={falha} />}
      {erro?.atalho && (
        <Link href={erro.atalho.href} className={`self-start ${ATALHO}`}>
          {erro.atalho.rotulo}
        </Link>
      )}
      <Button
        type="submit"
        className="self-start"
        aria-disabled={!podeConcluir || concluindo || undefined}
        aria-busy={concluindo || undefined}
      >
        {concluindo ? "Concluindo…" : "Concluir"}
      </Button>
    </Pilha>
  );
}
