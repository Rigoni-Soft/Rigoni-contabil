import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeVoltar } from "@/presentation/components/atoms/link-de-voltar.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

type CabecalhoDeTelaProps = {
  titulo?: string;
  descricao?: string;
  voltarHref?: string;
  voltarRotulo?: string;
  voltar?: React.ReactNode;
  etiqueta?: React.ReactNode;
  acao?: React.ReactNode;
};

export function CabecalhoDeTela({
  titulo,
  descricao,
  voltarHref,
  voltarRotulo,
  voltar,
  etiqueta,
  acao,
}: CabecalhoDeTelaProps) {
  const temVoltar = Boolean(voltarHref || voltar);
  return (
    <Caixa className={cn(temVoltar && !titulo && "mb-3")}>
      {voltarHref ? <LinkDeVoltar href={voltarHref}>{voltarRotulo}</LinkDeVoltar> : voltar}
      {titulo && (
        <Linha
          espaco={3}
          alinhar="inicio"
          justificar="entre"
          quebra
          className={cn(temVoltar && "mt-3", descricao ? "mb-2" : "mb-6")}
        >
          <Linha espaco={3} alinhar="centro" quebra>
            <Texto como="h1" variante="tela">
              {titulo}
            </Texto>
            {etiqueta}
          </Linha>
          {acao}
        </Linha>
      )}
      {descricao && (
        <Texto variante="apoio" className="mb-6">
          {descricao}
        </Texto>
      )}
    </Caixa>
  );
}
