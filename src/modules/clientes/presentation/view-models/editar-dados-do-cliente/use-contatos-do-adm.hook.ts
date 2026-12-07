import { useFieldArray, useForm } from "react-hook-form";

import type { ContatoProps } from "@/modules/clientes/domain/value-objects/contato.vo";
import { SETOR_ADM } from "@/shared/kernel/setores";

import {
  contatoNovo,
  type EditarCadastroOperacionalFormValues,
} from "../editar-cadastro-operacional/editar-cadastro-operacional.presenter";
import { contatosIniciais } from "../editar-cadastro-operacional/tipos-de-envio.presenter";
import { useContatosDoCadastro } from "../editar-cadastro-operacional/use-contatos-do-cadastro.hook";

export function useContatosDoAdm(clienteId: string, contatos: ContatoProps[]) {
  const form = useForm<EditarCadastroOperacionalFormValues>({
    defaultValues: {
      contatos: contatosIniciais(contatos, [], {
        verTodos: true,
        setor: SETOR_ADM,
        somenteLeitura: false,
      }),
    },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "contatos" });
  const linhas = useContatosDoCadastro({
    clienteId,
    form,
    campos: fields,
    remover: remove,
    destinos: [],
    tiposDeEnvio: [],
    setorDoCadastro: SETOR_ADM,
    // O ADM edita qualquer Contato como o Admin e não tem Destinos de envio.
    admin: true,
    verTodos: true,
  });

  return {
    register: form.register,
    control: form.control,
    errors: form.formState.errors,
    contatos: fields,
    onAdicionar: () => append(contatoNovo()),
    linhas,
  };
}
