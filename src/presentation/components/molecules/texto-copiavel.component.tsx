import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";

type TextoCopiavelProps = {
  id: string;
  rotulo: string;
  texto: string;
  rotuloDoBotao: string;
  linhas?: number;
  aviso?: string;
  aoCopiar: () => void;
};

export function TextoCopiavel({
  id,
  rotulo,
  texto,
  rotuloDoBotao,
  linhas = 2,
  aviso,
  aoCopiar,
}: TextoCopiavelProps) {
  return (
    <Pilha espaco="campo">
      <Label htmlFor={id}>{rotulo}</Label>
      <Textarea
        id={id}
        readOnly
        rows={linhas}
        value={texto}
        className="read-only:cursor-text read-only:opacity-100"
        onFocus={(evento) => evento.target.select()}
      />
      <Linha espaco={3} alinhar="centro" quebra>
        <Button type="button" variant="outline" size="sm" onClick={aoCopiar}>
          {rotuloDoBotao}
        </Button>
        <Texto variante="nota" role="status">
          {aviso}
        </Texto>
      </Linha>
    </Pilha>
  );
}
