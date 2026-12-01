import { rotaDoSetor } from "./setores";

export const LOGO_DO_ESCRITORIO = "/logos/logo-rigoni.jpeg";

export const LOGO_POR_SETOR: Record<string, string> = {
  simples_nacional: "/logos/logo-simples-nacional.jpeg",
  contabil: "/logos/logo-contabil.jpeg",
};

export type EscopoDoUsuario = {
  rotulo: string;
  descricao: string;
  home: string;
  logo: string;
};

export function logoDoUsuario({ papel, setor }: { papel: string; setor: string }): string {
  if (papel === "admin") return LOGO_DO_ESCRITORIO;
  return Object.hasOwn(LOGO_POR_SETOR, setor) ? LOGO_POR_SETOR[setor] : LOGO_DO_ESCRITORIO;
}

export function escopoDoUsuario({
  papel,
  setor,
  setorRotulo,
}: {
  papel: string;
  setor: string;
  setorRotulo: string;
}): EscopoDoUsuario {
  if (papel === "admin") {
    return {
      rotulo: "Todos os setores",
      descricao: "acesso a todos os setores",
      home: "/",
      logo: LOGO_DO_ESCRITORIO,
    };
  }
  return {
    rotulo: setorRotulo,
    descricao: `Setor: ${setorRotulo}`,
    home: rotaDoSetor(setor) ?? "/",
    logo: logoDoUsuario({ papel, setor }),
  };
}
