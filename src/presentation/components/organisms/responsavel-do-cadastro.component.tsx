import type { UseFormRegisterReturn } from "react-hook-form";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { CampoResponsavel } from "@/presentation/components/molecules/campo-responsavel.component";
import { FaixaSemResponsavel } from "@/presentation/components/molecules/faixa-sem-responsavel.component";
import { SEM_RESPONSAVEL_LABEL } from "@/shared/kernel/responsavel";

export type ResponsavelCampo = {
  editavel: boolean;
  nomeAtual: string;
  opcoes: { id: string; nome: string }[];
  onAbrir: () => void;
  estadoLista: "ok" | "carregando" | "erro";
  onTentarNovamente: () => void;
  semResponsavel?: boolean;
};

type ResponsavelDoCadastroProps = {
  responsavel: ResponsavelCampo;
  select: UseFormRegisterReturn;
  desabilitado: boolean;
};

export function ResponsavelDoCadastro({
  responsavel,
  select,
  desabilitado,
}: ResponsavelDoCadastroProps) {
  const campo = (
    <CampoResponsavel
      editavel={responsavel.editavel}
      nomeAtual={responsavel.nomeAtual}
      opcoes={responsavel.opcoes}
      semResponsavel={SEM_RESPONSAVEL_LABEL}
      estadoLista={responsavel.estadoLista}
      onAbrir={responsavel.onAbrir}
      onTentarNovamente={responsavel.onTentarNovamente}
      select={select}
      desabilitado={desabilitado}
    />
  );
  if (!responsavel.semResponsavel) return campo;

  return (
    <Pilha espaco={2}>
      <FaixaSemResponsavel />
      {campo}
    </Pilha>
  );
}
