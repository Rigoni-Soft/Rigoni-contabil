"use client";

import { ContatosDoCadastro } from "@/presentation/components/organisms/contatos-do-cadastro.component";
import type { DadosDoClienteDto } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";

import { useContatosDoAdm } from "./use-contatos-do-adm.hook";

type Props = { clienteId: string; contatos: DadosDoClienteDto["contatos"] };

export function ContatosDoAdmContainer({ clienteId, contatos }: Props) {
  const view = useContatosDoAdm(clienteId, contatos);

  return <ContatosDoCadastro {...view} readOnly={false} semRemocao />;
}
