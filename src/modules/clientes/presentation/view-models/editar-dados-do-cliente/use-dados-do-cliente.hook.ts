import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useHidratado } from "@/presentation/hooks/use-hidratado.hook";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import type { DadosDoClienteDto } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";
import { REGIME_LABEL } from "@/shared/kernel/regimes";

import { editarDadosDoClienteAction } from "./editar-dados-do-cliente.actions";
import {
  dadosDoClienteSchema,
  type DadosDoClienteFormValues,
} from "./editar-dados-do-cliente.schema";

export type DadosIniciaisDoCliente = Omit<DadosDoClienteDto, "contatos">;

export function useDadosDoCliente(dados: DadosIniciaisDoCliente) {
  const router = useRouter();
  const hidratado = useHidratado();
  const [erroServidor, setErroServidor] = useState<string>();
  const [sucesso, setSucesso] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DadosDoClienteFormValues>({
    resolver: zodResolver(dadosDoClienteSchema),
    defaultValues: {
      empresa: dados.empresa,
      cnpj: formatarCnpj(dados.cnpj),
      email: dados.email ?? "",
    },
  });

  const limparMensagens = () => {
    setErroServidor(undefined);
    setSucesso(false);
  };

  const salvar = async (valores: DadosDoClienteFormValues) => {
    limparMensagens();
    try {
      const resultado = await editarDadosDoClienteAction({ clienteId: dados.id, ...valores });
      if (!resultado.ok) {
        const campos = Object.entries(resultado.error.fields ?? {});
        for (const [campo, mensagens] of campos) {
          setError(campo as keyof DadosDoClienteFormValues, { message: mensagens[0] });
        }
        if (campos.length === 0) setErroServidor(resultado.error.message);
        return;
      }
      reset(valores);
      setSucesso(true);
      router.refresh();
    } catch (erro) {
      console.error("Falha ao salvar os dados do Cliente", erro);
      setErroServidor(mensagemDaFalha(erro));
    }
  };

  return {
    campos: {
      empresa: register("empresa"),
      cnpj: register("cnpj", {
        onChange: (evento) => setValue("cnpj", formatarCnpj(evento.target.value)),
      }),
      email: register("email"),
    },
    errors,
    regime: REGIME_LABEL[dados.regime] ?? dados.regime,
    onSubmit: handleSubmit(salvar),
    onCancelar: () => {
      reset();
      limparMensagens();
    },
    pendente: isSubmitting,
    oculto: !hidratado,
    erroServidor,
    sucesso,
  };
}
