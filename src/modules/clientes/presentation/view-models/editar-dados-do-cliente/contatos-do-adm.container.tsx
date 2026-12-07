"use client";

import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { ContatosDoCadastro } from "@/presentation/components/organisms/contatos-do-cadastro.component";
import type { DadosDoClienteDto } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";

import { useContatosDoAdm } from "./use-contatos-do-adm.hook";

type Props = { clienteId: string; contatos: DadosDoClienteDto["contatos"] };

export function ContatosDoAdmContainer({ clienteId, contatos }: Props) {
  const view = useContatosDoAdm(clienteId, contatos);

  return (
    <CartaoDaTela>
      <ContatosDoCadastro {...view} readOnly={false} semRemocao />
    </CartaoDaTela>
  );
}
