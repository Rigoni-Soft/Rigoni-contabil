import { Texto } from "@/presentation/components/atoms/texto.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";

export function DocumentosDoCadastro({ children }: { children: React.ReactNode }) {
  return (
    <CartaoDaTela>
      <Texto variante="subtitulo" como="h2">
        Documentos
      </Texto>
      {children}
    </CartaoDaTela>
  );
}
