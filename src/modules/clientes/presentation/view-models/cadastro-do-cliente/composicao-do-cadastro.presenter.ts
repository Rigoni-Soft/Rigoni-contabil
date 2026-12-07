import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ehDoAdm, usaCadastroDoRh } from "@/shared/kernel/papeis";

export function composicaoDoCadastro({ papel, setor }: { papel: string; setor: string }) {
  const ator = { papel, setor };
  const rh = usaCadastroDoRh(papel, setor);
  // O ADM pode editar os cadastros do SN e do RH, mas a tela dele é a dos dados da empresa.
  const tela = ehDoAdm(papel, setor) ? "adm" : rh ? "rh" : "operacional";
  return {
    tela: tela as "adm" | "rh" | "operacional",
    dadosDoCliente: pode(ator, "editar_dados_do_cliente"),
    anexarAlteracao: pode(ator, "anexar_alteracao_contratual"),
    readOnly: !pode(ator, rh ? "editar_cadastro_rh" : "editar_cadastro_operacional"),
  };
}
