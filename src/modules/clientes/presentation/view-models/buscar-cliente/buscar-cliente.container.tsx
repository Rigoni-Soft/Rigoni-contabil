"use client";

import { BuscaDeCliente } from "@/presentation/components/organisms/busca-de-cliente.component";
import { PainelDoCliente } from "@/presentation/components/organisms/painel-do-cliente.component";
import { EditarCadastroOperacionalContainer } from "@/modules/clientes/presentation/view-models/editar-cadastro-operacional/editar-cadastro-operacional.container";

import { useBuscaDeCliente, type EntradaDaBusca } from "./use-busca-de-cliente.hook";

export function BuscarClienteContainer(props: EntradaDaBusca) {
  const { painel, busca } = useBuscaDeCliente(props);

  if (painel) {
    const { cadastro, ...cabecalho } = painel;
    return (
      <PainelDoCliente {...cabecalho}>
        <EditarCadastroOperacionalContainer {...cadastro} />
      </PainelDoCliente>
    );
  }

  return <BuscaDeCliente {...busca} />;
}
