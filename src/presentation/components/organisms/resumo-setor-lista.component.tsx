import { Caixa, Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { ListaDeClientes } from "@/presentation/components/molecules/lista-de-clientes.component";
import {
  SeloDeParcelamento,
  type SeloDoParcelamento,
} from "@/presentation/components/molecules/selo-do-parcelamento.component";

type Cliente = {
  clienteId: string;
  empresa: string;
  cnpj: string;
  parcelamentos?: { codigo: string; interno: boolean; status: SeloDoParcelamento }[];
  retirada?: { desde: string; por: string };
};

type Props = {
  clientes: Cliente[];
  bucket: string;
  vazio?: string;
  rotaBase: string;
  paginacao?: { pagina: number; totalDePaginas: number };
};

function Retirada({ desde, por }: NonNullable<Cliente["retirada"]>) {
  return (
    <DadosEmLista
      dados={[
        { rotulo: "Sem responsável desde", valor: desde },
        { rotulo: "Retirado por", valor: por },
      ]}
      className="tabular-nums"
    />
  );
}

function Paginacao({
  pagina,
  totalDePaginas,
  base,
}: NonNullable<Props["paginacao"]> & { base: string }) {
  return (
    <Linha como="nav" aria-label="Páginas" alinhar="centro" espaco={3}>
      <Caixa className="flex-1">
        {pagina > 1 && <LinkDeAcao href={`${base}?pagina=${pagina - 1}`}>Anterior</LinkDeAcao>}
      </Caixa>
      <Texto variante="apoio" className="text-center">
        Página {pagina} de {totalDePaginas}
      </Texto>
      <Linha justificar="fim" className="flex-1">
        {pagina < totalDePaginas && (
          <LinkDeAcao href={`${base}?pagina=${pagina + 1}`}>Próxima</LinkDeAcao>
        )}
      </Linha>
    </Linha>
  );
}

function detalhesDe({ parcelamentos, retirada }: Cliente) {
  if (retirada) return <Retirada {...retirada} />;
  return parcelamentos && <Parcelamentos parcelamentos={parcelamentos} />;
}

function Parcelamentos({
  parcelamentos,
}: {
  parcelamentos: NonNullable<Cliente["parcelamentos"]>;
}) {
  return (
    <Grade como="ul" colunas="parcelamentos" espaco={2} aria-label="Parcelamentos">
      {parcelamentos.map((p) => (
        <Caixa como="li" key={p.codigo} className="col-span-3 grid grid-cols-subgrid items-center">
          <Texto como="span" variante="apoio" className="min-w-0 break-all">
            {p.codigo}
          </Texto>
          {p.interno ? (
            <Texto
              como="span"
              variante="nota"
              className="rounded-full border border-border px-2 py-0.5 font-medium"
            >
              Interno
            </Texto>
          ) : (
            <Caixa como="span" aria-hidden />
          )}
          <SeloDeParcelamento selo={p.status} />
        </Caixa>
      ))}
    </Grade>
  );
}

export function ResumoSetorLista({ clientes, bucket, vazio, rotaBase, paginacao }: Props) {
  if (clientes.length === 0) {
    return <Texto variante="apoio">{vazio ?? "Nenhum cliente neste status."}</Texto>;
  }

  const lista = (
    <ListaDeClientes
      clientes={clientes.map((cliente) => ({
        clienteId: cliente.clienteId,
        empresa: cliente.empresa,
        cnpj: cliente.cnpj,
        href: `/clientes/${cliente.clienteId}?voltarPara=${encodeURIComponent(`${rotaBase}/${bucket}`)}`,
        detalhes: detalhesDe(cliente),
      }))}
    />
  );
  if (!paginacao || paginacao.totalDePaginas <= 1) return lista;

  return (
    <Pilha espaco={4}>
      {lista}
      <Paginacao {...paginacao} base={`${rotaBase}/${bucket}`} />
    </Pilha>
  );
}
