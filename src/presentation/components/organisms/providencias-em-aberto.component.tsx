import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type Providencia = {
  chave: string;
  nome: string;
  obrigatoria: boolean;
  prazo: string | null;
  vencida: boolean;
};

type Empresa = {
  id: string;
  empresa: string;
  cnpj: string | null;
  tipo: string | null;
  href: string;
  vencidas: number;
  providencias: Providencia[];
};

type ProvidenciasEmAbertoProps = {
  titulo: string;
  empresas: Empresa[];
  prazoPorExtenso: (prazo: string | null) => string;
  rotuloDaPagina: string;
  anteriorHref?: string;
  proximaHref?: string;
  limparFiltroHref?: string;
};

export function ProvidenciasEmAberto({
  titulo,
  empresas,
  prazoPorExtenso,
  rotuloDaPagina,
  anteriorHref,
  proximaHref,
  limparFiltroHref,
}: ProvidenciasEmAbertoProps) {
  return (
    <Pilha espaco={3} como="section" aria-labelledby="providencias-em-aberto">
      <Linha alinhar="centro" justificar="entre" espaco={4} quebra>
        <Texto como="h2" variante="subtela" id="providencias-em-aberto">
          {titulo}
        </Texto>
        {limparFiltroHref && (
          <LinkDeAcao href={limparFiltroHref} variant="link">
            Ver todas as providências
          </LinkDeAcao>
        )}
      </Linha>
      {empresas.length === 0 ? (
        <Texto variante="apoio">Nenhuma providência em aberto.</Texto>
      ) : (
        <ListaComDivisores cartao>
          {empresas.map((empresa) => (
            <Pilha como="li" key={empresa.id} espaco={2} className="p-4">
              <Linha alinhar="centro" justificar="entre" espaco={3} quebra>
                <Linha alinhar="centro" espaco={2} quebra>
                  <Texto variante="corpo" como="span" className="font-semibold">
                    {empresa.empresa}
                  </Texto>
                  {empresa.tipo && <Etiqueta>{empresa.tipo}</Etiqueta>}
                  {empresa.vencidas > 0 && (
                    <Etiqueta className="border-destructive text-destructive">
                      {empresa.vencidas === 1 ? "1 vencida" : `${empresa.vencidas} vencidas`}
                    </Etiqueta>
                  )}
                </Linha>
                <LinkDeAcao
                  href={empresa.href}
                  variant="outline"
                  size="sm"
                  aria-label={`Providenciar: ${empresa.empresa}`}
                >
                  Providenciar
                </LinkDeAcao>
              </Linha>
              <Pilha como="ul" espaco={1}>
                {empresa.providencias.map((providencia) => (
                  <Linha como="li" key={providencia.chave} justificar="entre" espaco={3} quebra>
                    <Texto variante="apoio" como="span">
                      {providencia.nome}
                      {providencia.obrigatoria ? "" : " (pode ficar para depois)"}
                    </Texto>
                    <Texto
                      variante="apoio"
                      como="span"
                      className={providencia.vencida ? "font-semibold text-destructive" : undefined}
                    >
                      {providencia.vencida ? "Venceu em " : ""}
                      {prazoPorExtenso(providencia.prazo)}
                    </Texto>
                  </Linha>
                ))}
              </Pilha>
            </Pilha>
          ))}
        </ListaComDivisores>
      )}
      {(anteriorHref || proximaHref) && (
        <Linha
          como="nav"
          aria-label="Páginas"
          alinhar="centro"
          justificar="entre"
          espaco={3}
          quebra
        >
          {anteriorHref ? (
            <LinkDeAcao href={anteriorHref} variant="outline" size="sm">
              Anterior
            </LinkDeAcao>
          ) : (
            <Caixa como="span" />
          )}
          <Texto variante="apoio" como="span">
            {rotuloDaPagina}
          </Texto>
          {proximaHref ? (
            <LinkDeAcao href={proximaHref} variant="outline" size="sm">
              Próxima
            </LinkDeAcao>
          ) : (
            <Caixa como="span" />
          )}
        </Linha>
      )}
    </Pilha>
  );
}
