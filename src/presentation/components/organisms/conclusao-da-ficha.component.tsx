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
  tipo?: keyof typeof TEXTOS;
  acoesAoLado?: React.ReactNode;
};

const TEXTOS = {
  abertura: {
    titulo: "Concluir a abertura",
    apoio: "Registre o CNPJ emitido. O Cliente nasce com os dados deste formulário.",
    resultado: "Abertura concluída. O Cliente foi criado.",
  },
  transferencia: {
    titulo: "Concluir a transferência",
    apoio:
      "Confira o CNPJ. O Cliente nasce com os dados deste formulário e a origem da transferência.",
    resultado: "Transferência concluída. O Cliente foi criado.",
  },
  alteracao: {
    titulo: "Concluir a alteração",
    apoio: "Informe o CNPJ da empresa. As mudanças deste formulário são aplicadas ao Cliente.",
    resultado: "Alteração concluída. O Cliente foi atualizado.",
  },
};

const ATALHO = "text-sm underline underline-offset-4 pointer-coarse:py-3";
const ID_DO_FORMULARIO = "conclusao-da-ficha-formulario";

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
  tipo = "abertura",
  acoesAoLado,
}: ConclusaoDaFichaProps) {
  const transferencia = tipo === "transferencia";
  const textos = TEXTOS[tipo];
  if (hrefDoCliente) {
    return (
      <Linha espaco={3} alinhar="centro" justificar="entre" quebra>
        <AvisoDeStatus
          ref={refDoResultado}
          tabIndex={-1}
          tipo="sucesso"
          legivel
          texto={textos.resultado}
        />
        <LinkDeAcao href={hrefDoCliente} variant="link" className={ATALHO}>
          Abrir o Cliente
        </LinkDeAcao>
      </Linha>
    );
  }
  const alerta = falha ?? (transferencia ? erro?.texto : undefined);
  return (
    <Pilha espaco={3}>
      <Pilha
        espaco={3}
        como="form"
        id={ID_DO_FORMULARIO}
        noValidate
        aria-labelledby="conclusao-da-ficha"
        onSubmit={(evento: React.FormEvent) => {
          evento.preventDefault();
          if (!podeConcluir) aoSairDoCnpj?.();
          else if (!concluindo) aoConcluir();
        }}
      >
        <Texto como="h2" variante="subtela" id="conclusao-da-ficha">
          {textos.titulo}
        </Texto>
        <Texto variante="apoio">{textos.apoio}</Texto>
        <CampoDeCnpj
          id="conclusao-cnpj"
          obrigatorio={!transferencia}
          readOnly={transferencia}
          disabled={transferencia}
          value={cnpj}
          onChange={aoMudarCnpj}
          onBlur={aoSairDoCnpj}
          erro={transferencia ? undefined : erro?.texto}
          className="sm:max-w-xs"
        />
        {alerta && <AvisoDeStatus tipo="erro" legivel texto={alerta} />}
        {erro?.atalho && (
          <LinkDeAcao href={erro.atalho.href} variant="link" className={`self-start ${ATALHO}`}>
            {erro.atalho.rotulo}
          </LinkDeAcao>
        )}
      </Pilha>
      <Linha espaco={3} quebra alinhar="centro">
        <BotaoSalvar
          type="submit"
          form={ID_DO_FORMULARIO}
          rotulo="Concluir"
          rotuloOcupado="Concluindo…"
          ocupado={concluindo}
          aria-disabled={!podeConcluir || concluindo || undefined}
        />
        {acoesAoLado}
      </Linha>
    </Pilha>
  );
}
