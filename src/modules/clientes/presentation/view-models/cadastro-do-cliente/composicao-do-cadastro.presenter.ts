import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ehDoAdm, usaCadastroDoRh } from "@/shared/kernel/papeis";

type TelaDoCadastro = "adm" | "rh" | "operacional";

export function composicaoDoCadastro({ papel, setor }: { papel: string; setor: string }) {
  const ator = { papel, setor };
  const rh = usaCadastroDoRh(papel, setor);
  const tela: TelaDoCadastro = ehDoAdm(papel, setor) ? "adm" : rh ? "rh" : "operacional";
  return {
    tela,
    podeEditarDados: pode(ator, "editar_dados_do_cliente"),
    anexarAlteracao: pode(ator, "anexar_alteracao_contratual"),
    readOnly: !pode(ator, rh ? "editar_cadastro_rh" : "editar_cadastro_operacional"),
  };
}
