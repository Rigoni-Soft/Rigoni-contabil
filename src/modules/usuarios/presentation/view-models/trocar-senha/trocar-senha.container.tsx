"use client";

import { TrocarSenhaForm } from "@/presentation/components/organisms/trocar-senha-form.component";

import { useTrocarSenha } from "./use-trocar-senha.hook";

export function TrocarSenhaContainer() {
  return <TrocarSenhaForm {...useTrocarSenha()} />;
}
