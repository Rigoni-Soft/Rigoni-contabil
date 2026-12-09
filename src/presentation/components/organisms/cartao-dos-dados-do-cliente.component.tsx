import { NotaDeObrigatorio } from "@/presentation/components/atoms/nota-de-obrigatorio.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";

export function CartaoDosDadosDoCliente({ children }: { children: React.ReactNode }) {
  return (
    <CartaoDaTela>
      <NotaDeObrigatorio />
      {children}
    </CartaoDaTela>
  );
}
