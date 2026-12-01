"use client";

import { CriarClienteForm } from "@/presentation/components/organisms/criar-cliente-form.component";

import { useCriarCliente } from "./use-criar-cliente.hook";

export function CriarClienteContainer() {
  return <CriarClienteForm {...useCriarCliente()} />;
}
