import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";

type DadosDoClienteDoSocietarioProps = {
  cliente: { cnpj: string; regime: string } | null;
  tentarNovamenteHref: string;
  documentoContratual: React.ReactNode;
};

export function DadosDoClienteDoSocietario({
  cliente,
  tentarNovamenteHref,
  documentoContratual,
}: DadosDoClienteDoSocietarioProps) {
  if (!cliente) {
    return (
      <FalhaDeCarga
        texto="Não foi possível carregar o Cliente."
        tentarNovamenteHref={tentarNovamenteHref}
      />
    );
  }
  return (
    <CartaoDaTela>
      <DadosEmLista
        dados={[
          { rotulo: "CNPJ", valor: cliente.cnpj },
          { rotulo: "Regime", valor: cliente.regime },
        ]}
      />
      {documentoContratual}
    </CartaoDaTela>
  );
}
