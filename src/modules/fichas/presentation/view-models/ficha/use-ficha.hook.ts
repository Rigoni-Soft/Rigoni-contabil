import { useState } from "react";
import { useRouter } from "next/navigation";

import type { FichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  consultarCepAction,
  enviarFichaAction,
  salvarPassoDaFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import {
  dadosIniciais,
  dadosParaSalvar,
  PASSO_DA_REVISAO,
  passosDoAssistente,
  pendenciasDaFicha,
  podeEnviar,
  trilhaDoAssistente,
  type DadosDaFicha,
  type PassoComDados,
  type PassoDoAssistente,
} from "./ficha.presenter";

export type FichaDoAssistente = {
  id: string;
  estado: string;
  passos: FichaDto["passos"];
  veValores: boolean;
};

const ERRO_AO_SALVAR = "Não foi possível salvar o rascunho. Tente novamente.";
const ERRO_AO_ENVIAR = "Não foi possível enviar a Ficha. Tente novamente.";
const AVISO_DO_CEP = "Não foi possível consultar o CEP agora. Preencha o endereço à mão.";

export function useFicha({ id, estado, passos, veValores }: FichaDoAssistente) {
  const router = useRouter();
  const [dados, setDados] = useState<DadosDaFicha>(() => dadosIniciais(passos));
  const [passoAtual, setPassoAtual] = useState<PassoDoAssistente>("empresa");
  const [sujos, setSujos] = useState<ReadonlySet<PassoComDados>>(new Set());
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(estado !== "rascunho");
  const [erro, setErro] = useState<string | undefined>();
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoDoCep, setAvisoDoCep] = useState<string | undefined>();

  const pendencias = pendenciasDaFicha(dados);
  const ordem = passosDoAssistente(veValores);

  const mudar = <P extends PassoComDados>(passo: P, parcial: Partial<DadosDaFicha[P]>) => {
    setDados((atual) => ({ ...atual, [passo]: { ...atual[passo], ...parcial } }));
    setSujos((atual) => new Set(atual).add(passo));
  };

  const salvarSujos = async (): Promise<boolean> => {
    for (const passo of sujos) {
      const resultado = await salvarPassoDaFichaAction({
        fichaId: id,
        passo,
        dados: dadosParaSalvar(passo, dados),
      });
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_AO_SALVAR);
        return false;
      }
    }
    setSujos(new Set());
    return true;
  };

  const executar = async <T>(
    marcar: (ativo: boolean) => void,
    mensagemDeFalha: string,
    passos: () => Promise<T>,
  ): Promise<T | undefined> => {
    marcar(true);
    setErro(undefined);
    try {
      return await passos();
    } catch {
      setErro(mensagemDeFalha);
      return undefined;
    } finally {
      marcar(false);
    }
  };

  const irPara = async (destino: PassoDoAssistente) => {
    if (destino === passoAtual) return;
    if (enviada || sujos.size === 0) {
      setErro(undefined);
      setPassoAtual(destino);
      return;
    }
    const salvo = await executar(setSalvando, ERRO_AO_SALVAR, salvarSujos);
    if (salvo) setPassoAtual(destino);
  };

  const vizinho = (deslocamento: number) => ordem[ordem.indexOf(passoAtual) + deslocamento];
  const anterior = vizinho(-1);
  const proximo = vizinho(1);

  const buscarCep = async () => {
    const cep = dados.endereco.cep.replace(/\D/g, "");
    if (buscandoCep || cep.length !== 8) return;
    setAvisoDoCep(undefined);
    setBuscandoCep(true);
    try {
      const resultado = await consultarCepAction({ cep });
      if (!resultado.ok) {
        setAvisoDoCep(resultado.error.code === "NOT_FOUND" ? "CEP não encontrado." : AVISO_DO_CEP);
        return;
      }
      const { logradouro, bairro, cidade, uf } = resultado.data;
      mudar("endereco", { logradouro, bairro, cidade, uf });
    } catch {
      setAvisoDoCep(AVISO_DO_CEP);
    } finally {
      setBuscandoCep(false);
    }
  };

  const enviar = async () => {
    const enviadaAgora = await executar(setEnviando, ERRO_AO_ENVIAR, async () => {
      if (!(await salvarSujos())) return false;
      const resultado = await enviarFichaAction({ fichaId: id });
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_AO_ENVIAR);
        return false;
      }
      return true;
    });
    if (!enviadaAgora) return;
    setEnviada(true);
    router.refresh();
  };

  return {
    dados,
    mudar,
    passoAtual,
    trilha: trilhaDoAssistente(veValores, passoAtual, pendencias),
    pendencias,
    podeEnviar: podeEnviar(dados),
    ehRevisao: passoAtual === PASSO_DA_REVISAO,
    irPara,
    aoVoltar: anterior ? () => void irPara(anterior) : undefined,
    aoAvancar: proximo ? () => void irPara(proximo) : undefined,
    salvando,
    enviando,
    enviada,
    erro,
    buscandoCep,
    avisoDoCep,
    buscarCep,
    enviar,
  };
}
