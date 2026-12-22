import { BotaoSalvar } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { NotaDeObrigatorio } from "@/presentation/components/atoms/nota-de-obrigatorio.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeCnpj } from "@/presentation/components/molecules/campo-de-cnpj.component";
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
        value={cnpj}
        onChange={aoMudarCnpj}
        erro={erro}
        className="max-w-xs"
      />
      {atalho && (
        <LinkDeAcao
          href={atalho.href}
          variant="link"
          className="h-auto w-fit p-0 pointer-coarse:py-3"
        >
          {atalho.rotulo}
        </LinkDeAcao>
      )}
      <BotaoSalvar
        type="submit"
        className="w-fit"
        rotulo="Abrir formulário"
        rotuloOcupado="Abrindo…"
        ocupado={abrindo}
      />
    </Pilha>
  );
}
