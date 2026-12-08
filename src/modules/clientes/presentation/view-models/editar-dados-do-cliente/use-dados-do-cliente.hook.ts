import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { useHidratado } from "@/presentation/view-models/hidratacao/use-hidratado.hook";
import type { DadosDoClienteDto } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import { REGIME_LABEL } from "@/shared/kernel/regimes";

import { buscarClientesKeys } from "../buscar-cliente/buscar-cliente.queries";
import { editarDadosDoClienteAction } from "./editar-dados-do-cliente.actions";
import {
  dadosDoClienteSchema,
  type DadosDoClienteFormValues,
} from "./editar-dados-do-cliente.schema";

export type DadosIniciaisDoCliente = Omit<DadosDoClienteDto, "contatos">;

const valoresDoFormulario = ({
  empresa,
  cnpj,
  email,
}: Pick<DadosIniciaisDoCliente, "empresa" | "cnpj" | "email">): DadosDoClienteFormValues => ({
  empresa,
  cnpj: formatarCnpj(cnpj),
  email: email ?? "",
});

export function useDadosDoCliente(
  dados: DadosIniciaisDoCliente,
  aoMudarPendencia?: (pendente: boolean) => void,
) {
  const router = useRouter();
  const hidratado = useHidratado();
  const [erroServidor, setErroServidor] = useState<string>();
  const [sucesso, setSucesso] = useState(false);
  const [lido, setLido] = useState(() => ({
    empresa: dados.empresa,
    cnpj: dados.cnpj,
    email: dados.email,
  }));
  const queryClient = useQueryClient();
  const edicao = useMutation({
    mutationFn: (input: Parameters<typeof editarDadosDoClienteAction>[0]) =>
      editarDadosDoClienteAction(input),
    networkMode: "always",
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<DadosDoClienteFormValues>({
    resolver: zodResolver(dadosDoClienteSchema),
    defaultValues: valoresDoFormulario(dados),
  });

  useEffect(() => {
    aoMudarPendencia?.(isDirty);
    return () => aoMudarPendencia?.(false);
  }, [isDirty, aoMudarPendencia]);

  const limparMensagens = () => {
    setErroServidor(undefined);
    setSucesso(false);
  };

  const recusar = (erro: { message: string; fields?: Record<string, string[]> }) => {
    const campos = Object.entries(erro.fields ?? {});
    if (campos.length === 0) return setErroServidor(erro.message);
    campos.forEach(([campo, mensagens], indice) =>
      setError(
        campo as keyof DadosDoClienteFormValues,
        { message: mensagens[0] },
        { shouldFocus: indice === 0 },
      ),
    );
  };

  const enviar = async (valores: DadosDoClienteFormValues) => {
    const resultado = await edicao.mutateAsync({ clienteId: dados.id, lido, ...valores });
    if (!resultado.ok) return recusar(resultado.error);
    setLido(resultado.data);
    reset(valoresDoFormulario(resultado.data));
    setSucesso(true);
    router.refresh();
    await queryClient.invalidateQueries({ queryKey: buscarClientesKeys.todas });
  };

  const salvar = async (valores: DadosDoClienteFormValues) => {
    limparMensagens();
    try {
      await enviar(valores);
    } catch (erro) {
      console.error("Falha ao salvar os dados do Cliente", erro);
      setErroServidor(mensagemDaFalha(erro));
    }
  };

  return {
    campos: { empresa: register("empresa"), email: register("email") },
    control,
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
