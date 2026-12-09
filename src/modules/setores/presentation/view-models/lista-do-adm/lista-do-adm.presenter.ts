import type { SetorDoAdmDto } from "@/modules/setores/application/ports/in/listar-setores-do-adm.provider";

export function setoresDoAdm(setores: SetorDoAdmDto[]) {
  return setores.map(({ slug, nome, ativo, recepcao, lider, pessoasAtivas }) => {
    const pessoas = `${pessoasAtivas} ${pessoasAtivas === 1 ? "pessoa ativa" : "pessoas ativas"}`;
    return {
      slug,
      nome,
      ativo,
      recepcao,
      apoio: `${lider ? `Líder: ${lider}` : "Sem Líder"} · ${pessoas}`,
    };
  });
}
