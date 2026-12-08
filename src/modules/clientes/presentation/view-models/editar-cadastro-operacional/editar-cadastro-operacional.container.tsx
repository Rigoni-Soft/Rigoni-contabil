"use client";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CartaoDosDadosDoCliente } from "@/presentation/components/organisms/cartao-dos-dados-do-cliente.component";
import { EditarCadastroOperacionalForm } from "@/presentation/components/organisms/editar-cadastro-operacional-form.component";
import type { DocumentoContratualVisivelDto } from "@/modules/clientes/application/ports/in/documentos-contratuais-cliente.provider";
import { REGIME_LABEL } from "@/shared/kernel/regimes";

import { guiasDaParcela } from "../anexar-guia-parcela-pgfn/anexar-guia-parcela-pgfn.container";
import { DocumentoContratualDoClienteContainer } from "../visualizar-documento-contratual/documento-contratual-do-cliente.container";
import {
  useEditarCadastroOperacional,
  type EntradaDoCadastroOperacional,
} from "./use-editar-cadastro-operacional.hook";

type Props = Omit<EntradaDoCadastroOperacional, "podeAtribuirResponsavel"> & {
  podeAtribuirResponsavel?: boolean;
  documentosContratuais?: DocumentoContratualVisivelDto[];
  podeAnexar?: boolean;
  alteracaoEmFoco?: number;
  semIdentificacao?: boolean;
  identificacao?: React.ReactNode;
};

export function EditarCadastroOperacionalContainer({
  documentosContratuais,
  podeAnexar,
  alteracaoEmFoco,
  semIdentificacao,
  identificacao,
  podeAtribuirResponsavel = false,
  ...entrada
}: Props) {
  const { aplicavel, view } = useEditarCadastroOperacional({ ...entrada, podeAtribuirResponsavel });
  const { dados } = entrada;

  if (!dados) {
    return <Texto variante="apoio">Cliente não encontrado.</Texto>;
  }

  const documento = (
    <DocumentoContratualDoClienteContainer
      clienteId={dados.id}
      documentosIniciais={documentosContratuais}
      podeAnexar={podeAnexar}
      alteracaoEmFoco={alteracaoEmFoco}
    />
  );

  if (!aplicavel || !view) {
    return (
      <Pilha espaco={6}>
        {identificacao && <CartaoDosDadosDoCliente>{identificacao}</CartaoDosDadosDoCliente>}
        <Texto variante="apoio" role="status">
          O Cadastro operacional do Simples Nacional não se aplica ao Regime{" "}
          {REGIME_LABEL[dados.regime] ?? dados.regime}.
        </Texto>
        {documento}
      </Pilha>
    );
  }

  return (
    <EditarCadastroOperacionalForm
      {...view}
      cabecalho={semIdentificacao ? undefined : view.cabecalho}
      guiasDaParcela={guiasDaParcela}
      documentoContratual={documento}
      identificacao={identificacao}
    />
  );
}
