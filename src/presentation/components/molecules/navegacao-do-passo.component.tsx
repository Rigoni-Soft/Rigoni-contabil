import { Linha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";

type NavegacaoDoPassoProps = {
  aoVoltar?: () => void;
  aoAvancar?: () => void;
  aoEnviar?: () => void;
  rotuloDoEnviar?: string;
  podeEnviar?: boolean;
  enviando?: boolean;
  salvando: boolean;
};

export function NavegacaoDoPasso({
  aoVoltar,
  aoAvancar,
  aoEnviar,
  rotuloDoEnviar = "Enviar",
  podeEnviar = true,
  enviando = false,
  salvando,
}: NavegacaoDoPassoProps) {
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
      {aoEnviar && (
        <Button
          type="button"
          aria-disabled={!podeEnviar || enviando || undefined}
          aria-busy={enviando || undefined}
          onClick={() => {
            if (podeEnviar && !enviando) aoEnviar();
          }}
        >
          {enviando ? "Enviando…" : rotuloDoEnviar}
        </Button>
      )}
      <Texto variante="nota" role="status" className="self-center">
        {salvando ? "Salvando o rascunho…" : ""}
      </Texto>
    </Linha>
  );
}
