import { Linha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

export function FilaEscolhida({ titulo, hrefDeTodas }: { titulo: string; hrefDeTodas: string }) {
  return (
    <Linha alinhar="centro" justificar="entre" espaco={3} quebra>
      <Texto como="h2" variante="subtela">
        {titulo}
      </Texto>
      <LinkDeAcao href={hrefDeTodas} variant="link" className="h-auto p-0 pointer-coarse:py-3">
        Ver todos os formulários
      </LinkDeAcao>
    </Linha>
  );
}
