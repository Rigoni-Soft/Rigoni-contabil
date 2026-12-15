import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoSalvar } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeCnpj } from "@/presentation/components/molecules/campo-de-cnpj.component";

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
  /** Na transferência o CNPJ já veio no formulário: só se confere. */
  transferencia?: boolean;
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
  transferencia = false,
}: ConclusaoDaFichaProps) {
  if (hrefDoCliente) {
    return (
      <Linha espaco={3} alinhar="centro" quebra>
        <AvisoDeStatus
          ref={refDoResultado}
          tabIndex={-1}
          tipo="sucesso"
          legivel
          texto={
            transferencia
              ? "Transferência concluída. O Cliente foi criado."
              : "Abertura concluída. O Cliente foi criado."
          }
        />
        <LinkDeAcao href={hrefDoCliente} variant="link" className={ATALHO}>
          Abrir o Cliente
        </LinkDeAcao>
      </Linha>
    );
  }
  return (
    <Pilha
      espaco={3}
      como="form"
      noValidate
      aria-labelledby="conclusao-da-ficha"
      onSubmit={(evento: React.FormEvent) => {
        evento.preventDefault();
        if (!podeConcluir) aoSairDoCnpj?.();
        else if (!concluindo) aoConcluir();
      }}
    >
      <Texto como="h2" variante="subtela" id="conclusao-da-ficha">
        {transferencia ? "Concluir a transferência" : "Concluir a abertura"}
      </Texto>
      <Texto variante="apoio">
        {transferencia
          ? "Confira o CNPJ. O Cliente nasce com os dados deste formulário e a origem da transferência."
          : "Registre o CNPJ emitido. O Cliente nasce com os dados deste formulário."}
      </Texto>
      <CampoDeCnpj
        id="conclusao-cnpj"
        obrigatorio
        readOnly={transferencia}
        value={cnpj}
        onChange={aoMudarCnpj}
        onBlur={aoSairDoCnpj}
        erro={erro?.texto}
        className="sm:max-w-xs"
      />
      {falha && <AvisoDeStatus tipo="erro" legivel texto={falha} />}
      {erro?.atalho && (
        <LinkDeAcao href={erro.atalho.href} variant="link" className={`self-start ${ATALHO}`}>
          {erro.atalho.rotulo}
        </LinkDeAcao>
      )}
      <BotaoSalvar
        type="submit"
        rotulo="Concluir"
        rotuloOcupado="Concluindo…"
        ocupado={concluindo}
        aria-disabled={!podeConcluir || concluindo || undefined}
        className="self-start"
      />
    </Pilha>
  );
}
