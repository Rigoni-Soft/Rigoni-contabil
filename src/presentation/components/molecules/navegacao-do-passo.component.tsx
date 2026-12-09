import { Linha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";

type NavegacaoDoPassoProps = {
  aoVoltar?: () => void;
  aoAvancar?: () => void;
  salvando: boolean;
};

export function NavegacaoDoPasso({ aoVoltar, aoAvancar, salvando }: NavegacaoDoPassoProps) {
  return (
    <Linha espaco={2} alinhar="centro" quebra>
      {aoVoltar && (
        <Button type="button" variant="outline" onClick={aoVoltar}>
          Anterior
        </Button>
      )}
      {aoAvancar && (
        <Button type="button" onClick={aoAvancar}>
          Próximo
        </Button>
      )}
      <Texto variante="nota" role="status" className="self-center">
        {salvando ? "Salvando o rascunho…" : ""}
      </Texto>
    </Linha>
  );
}
