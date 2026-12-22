import { useState } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import type { FichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  consultarCepAction,
  criarFichaDeAberturaAction,
  enviarFichaAction,
  salvarPassoDaFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { hrefDaFicha } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import { sociosParaDocumento } from "./documentos.presenter";
import {
  dadosIniciais,
  dadosParaSalvar,
  errosDaEmpresa,
  PASSO_DA_REVISAO,
  passosDoAssistente,
  pendenciasDaFicha,
  podeEnviar,
  trilhaDoAssistente,
  type CampoObrigatorioDaEmpresa,
  type DadosDaFicha,
  type PassoComDados,
  type PassoDoAssistente,
  type TipoDoAssistente,
} from "./ficha.presenter";
import { useAtividadesDaFicha } from "./use-atividades-da-ficha.hook";
import { useDocumentosDaFicha } from "./use-documentos-da-ficha.hook";

export type FichaDoAssistente = {
  id: string | null;
  tipo?: TipoDoAssistente;
  estado: string;
  passos: FichaDto["passos"];
  veValores: boolean;
  acoes: FichaDto["acoes"];
  comOProspect?: boolean;
  comOAdm?: boolean;
  enviaAoAdm?: boolean;
  acoesComOProspect?: FichaDto["acoes"];
  delegadoNome?: string;
  motivo?: string;
  pedidoDeCancelamento?: FichaDto["pedidoDeCancelamento"];
};

const ESTADOS_COM_QUEM_PREENCHE = ["rascunho", "devolvida"];

const ERRO_AO_SALVAR = "Não foi possível salvar o rascunho. Tente novamente.";
const ERRO_AO_ENVIAR = "Não foi possível enviar o formulário. Tente novamente.";
const AVISO_DO_CEP = "Não foi possível consultar o CEP agora. Preencha o endereço à mão.";

export function useFicha({
  id,
  tipo = "abertura",
  estado,
  passos,
  veValores,
  acoes: acoesDoServidor,
  comOProspect: comOProspectDoServidor = false,
  acoesComOProspect,
  delegadoNome,
  motivo,
  pedidoDeCancelamento = null,
  comOAdm = false,
  enviaAoAdm = false,
}: FichaDoAssistente) {
  const router = useRouter();
  const [linkNaFichaNova, setLinkNaFichaNova] = useState(false);
  const comOProspect = id === null ? linkNaFichaNova : comOProspectDoServidor;
  const acoes =
    id === null && linkNaFichaNova && acoesComOProspect ? acoesComOProspect : acoesDoServidor;
  const [idCriado, setIdCriado] = useState<string | null>(null);
  const fichaId = idCriado ?? id;
  const [dados, setDados] = useState<DadosDaFicha>(() => dadosIniciais(passos));
  const [passoAtual, setPassoAtual] = useState<PassoDoAssistente>(
    () =>
      (estado === "rascunho" || !acoesDoServidor.enviar
        ? "empresa"
        : passosDoAssistente(veValores, tipo).at(-1)) ?? "empresa",
  );
  const [sujos, setSujos] = useState<ReadonlySet<PassoComDados>>(new Set());
  const assinatura = JSON.stringify(passos);
  const [passosLidos, setPassosLidos] = useState(assinatura);
  if (assinatura !== passosLidos) {
    setPassosLidos(assinatura);
    setDados((atual) => ({
      ...dadosIniciais(passos),
      ...Object.fromEntries([...sujos].map((passo) => [passo, atual[passo]])),
    }));
  }
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviadaNoEstado, setEnviadaNoEstado] = useState<string | null>(null);
  const enviada =
    enviadaNoEstado === estado || (!acoes.enviar && !ESTADOS_COM_QUEM_PREENCHE.includes(estado));
  const [erro, setErro] = useState<string | undefined>();
  const [erroNaBarra, setErroNaBarra] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoDoCep, setAvisoDoCep] = useState<string | undefined>();
  const [tocados, setTocados] = useState<ReadonlySet<CampoObrigatorioDaEmpresa>>(new Set());

  const ordem = passosDoAssistente(veValores, tipo);

  const mudar = <P extends PassoComDados>(passo: P, parcial: Partial<DadosDaFicha[P]>) => {
    setDados((atual) => ({ ...atual, [passo]: { ...atual[passo], ...parcial } }));
    setSujos((atual) => new Set(atual).add(passo));
  };

  const garantirFicha = async (): Promise<string | null> => {
    if (fichaId) return fichaId;
    const criada = await criarFichaDeAberturaAction();
    if (!criada.ok) {
      setErro(criada.error.message || ERRO_AO_SALVAR);
      return null;
    }
    setIdCriado(criada.data.id);
    window.history.replaceState(null, "", hrefDaFicha(criada.data.id));
    return criada.data.id;
  };

  const atividades = useAtividadesDaFicha({ passos, garantirFicha });

  const salvarSujos = async (): Promise<string | null> => {
    if (sujos.size === 0) return fichaId;
    const alvo = await garantirFicha();
    if (!alvo) return null;
    for (const passo of sujos) {
      const resultado = await salvarPassoDaFichaAction({
        fichaId: alvo,
        passo,
        dados: dadosParaSalvar(passo, dados),
      });
      if (!resultado.ok) {
        setErro(resultado.error.message || ERRO_AO_SALVAR);
        return null;
      }
    }
    setSujos(new Set());
    if (tipo === "alteracao") router.refresh();
    return alvo;
  };

  const documentos = useDocumentosDaFicha({
    fichaId,
    estado,
    socios: sociosParaDocumento(dados.socios.socios),
    garantirFicha: () => (sujos.size > 0 ? salvarSujos() : garantirFicha()),
  });
  const pendencias = [...pendenciasDaFicha(dados, tipo), ...documentos.pendencias];

  const executar = async <T>(
    marcar: (ativo: boolean) => void,
    operacao: () => Promise<T>,
    daBarra = false,
  ): Promise<T | undefined> => {
    marcar(true);
    setErro(undefined);
    setErroNaBarra(daBarra);
    try {
      return await operacao();
    } catch (falha) {
      console.error("Falha ao salvar ou enviar o formulário", falha);
      setErro(mensagemDaFalha(falha));
      return undefined;
    } finally {
      marcar(false);
    }
  };

  const irPara = async (destino: PassoDoAssistente) => {
    if (destino === passoAtual) return;
    if (!acoes.editar || sujos.size === 0) {
      setErro(undefined);
      setPassoAtual(destino);
      return;
    }
    const salvo = await executar(setSalvando, salvarSujos);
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
    } catch (falha) {
      console.error("Falha ao consultar o CEP", falha);
      setAvisoDoCep(AVISO_DO_CEP);
    } finally {
      setBuscandoCep(false);
    }
  };

  const enviar = async (daBarra = false): Promise<boolean> => {
    const enviadaAgora = await executar(
      setEnviando,
      async () => {
        const alvo = await salvarSujos();
        if (!alvo) {
          setErro((atual) => atual ?? ERRO_AO_ENVIAR);
          return false;
        }
        const resultado = await enviarFichaAction({ fichaId: alvo });
        if (!resultado.ok) {
          setErro(resultado.error.message || ERRO_AO_ENVIAR);
          return false;
        }
        return true;
      },
      daBarra,
    );
    if (!enviadaAgora) return false;
    setEnviadaNoEstado(estado);
    router.refresh();
    return true;
  };

  const salvarPendentes = async (daBarra = false): Promise<string | null> => {
    const alvo = await executar(
      setSalvando,
      async () => {
        const salva = await salvarSujos();
        return salva ?? (sujos.size === 0 ? await garantirFicha() : null);
      },
      daBarra,
    );
    return alvo ?? null;
  };

  return {
    dados,
    mudar,
    atividades,
    documentos,
    tipo,
    errosDaEmpresa: errosDaEmpresa(dados.empresa, tocados, tipo),
    aoSairDoCampo: (campo: CampoObrigatorioDaEmpresa) =>
      setTocados((atual) => new Set(atual).add(campo)),
    passoAtual,
    trilha: trilhaDoAssistente(veValores, passoAtual, pendencias, enviada, tipo),
    pendencias,
    podeEnviar: podeEnviar(dados, tipo),
    ehRevisao: passoAtual === PASSO_DA_REVISAO,
    irPara,
    aoVoltar: anterior ? () => void irPara(anterior) : undefined,
    aoAvancar: proximo ? () => void irPara(proximo) : undefined,
    salvando,
    enviando,
    enviada,
    enviadaAgora: enviadaNoEstado !== null,
    estado,
    acoes,
    comOProspect,
    comOAdm,
    enviaAoAdm,
    marcarLinkNaFichaNova: setLinkNaFichaNova,
    delegadoNome,
    motivo,
    pedidoDeCancelamento,
    fichaId,
    jaGravada: id !== null,
    salvarPendentes,
    podeEditar: acoes.editar,
    podeEnviarDaqui: acoes.enviar && !enviada,
    erro: erroNaBarra ? undefined : erro,
    erroDaBarra: erroNaBarra ? erro : undefined,
    buscandoCep,
    avisoDoCep,
    buscarCep,
    enviar,
  };
}
