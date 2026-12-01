"use client";

import { Texto } from "@/presentation/components/atoms/texto.component";
import { EditarCadastroRhForm } from "@/presentation/components/organisms/editar-cadastro-rh-form.component";
import type { DocumentoContratualVisivelDto } from "@/modules/clientes/application/ports/in/documentos-contratuais-cliente.provider";

import { guiasDaParcela } from "../anexar-guia-parcela-pgfn/anexar-guia-parcela-pgfn.container";
import { DocumentoContratualDoClienteContainer } from "../visualizar-documento-contratual/documento-contratual-do-cliente.container";
import { useEditarCadastroRh, type EntradaDoCadastroRh } from "./use-editar-cadastro-rh.hook";

type Props = EntradaDoCadastroRh & {
  documentosContratuais?: DocumentoContratualVisivelDto[];
  responsavel?: React.ReactNode;
  acompanhamento?: React.ReactNode;
};

export function EditarCadastroRhContainer({
  documentosContratuais,
  responsavel,
  acompanhamento,
  ...entrada
}: Props) {
  const { view } = useEditarCadastroRh(entrada);
  const { dados } = entrada;

  if (!dados || !view) return <Texto variante="apoio">Cliente não encontrado.</Texto>;

  return (
    <EditarCadastroRhForm
      {...view}
      guiasDaParcela={guiasDaParcela}
      responsavel={responsavel}
      acompanhamento={acompanhamento}
      documentoContratual={
        <DocumentoContratualDoClienteContainer
          clienteId={dados.id}
          documentosIniciais={documentosContratuais}
          podeAnexar={false}
        />
      }
    />
  );
}
