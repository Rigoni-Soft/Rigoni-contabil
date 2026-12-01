import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { opcaoUnica } from "@/shared/kernel/opcoes";
import type { PapelCadastravel } from "@/shared/kernel/papeis";

import { criarUsuarioAction } from "./criar-usuario.actions";
import { criarUsuarioSchema, type CriarUsuarioFormValues } from "./criar-usuario.schema";

type ContaCriada = { nome: string; email: string; senhaProvisoria: string };

export type CriarUsuarioContainerProps = {
  papeisDisponiveis: PapelCadastravel[];
  setoresDisponiveis: { slug: string; nome: string }[];
};

export function useCriarUsuario({
  papeisDisponiveis,
  setoresDisponiveis,
}: CriarUsuarioContainerProps) {
  const [pendente, setPendente] = useState(false);
  const [erroServidor, setErroServidor] = useState<string | undefined>();
  const [criado, setCriado] = useState<ContaCriada | undefined>();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CriarUsuarioFormValues>({ resolver: zodResolver(criarUsuarioSchema) });

  const valorInicial: CriarUsuarioFormValues = {
    nome: "",
    email: "",
    papel: (opcaoUnica(papeisDisponiveis) ?? "") as CriarUsuarioFormValues["papel"],
    setor: (opcaoUnica(setoresDisponiveis)?.slug ?? "") as CriarUsuarioFormValues["setor"],
  };

  const aoCadastrarNovo = () => {
    setCriado(undefined);
    setErroServidor(undefined);
    reset(valorInicial);
  };

  const aoSubmeter = handleSubmit(async (valores) => {
    setPendente(true);
    setErroServidor(undefined);

    try {
      const resultado = await criarUsuarioAction(valores);
      if (!resultado.ok) {
        setErroServidor(resultado.error.message);
        return;
      }

      setCriado({
        nome: resultado.data.usuario.nome,
        email: resultado.data.usuario.email,
        senhaProvisoria: resultado.data.senhaProvisoria,
      });
    } catch {
      setErroServidor("Falha inesperada. Tente novamente.");
    } finally {
      setPendente(false);
    }
  });
  return {
    register,
    errors,
    onSubmit: aoSubmeter,
    pendente,
    erroServidor,
    criado,
    onCadastrarNovo: aoCadastrarNovo,
    papeisDisponiveis,
    setoresDisponiveis,
  };
}
