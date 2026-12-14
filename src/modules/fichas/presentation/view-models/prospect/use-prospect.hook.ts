import { useEffect, useRef, useState } from "react";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { useTermoDeBuscaAdiado } from "@/presentation/view-models/busca/use-termo-de-busca-adiado.hook";
import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import { sociosParaDocumento } from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import {
  dadosIniciais,
  errosDaEmpresa,
  type CampoObrigatorioDaEmpresa,
  type DadosDaFicha,
  type PassoComDados,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

import {
  atividadesSalvas,
  dadosDoPassoDoProspect,
  errosDaIdentificacao,
  PASSOS_DO_PROSPECT,
  pendenciasDoProspect,
  type PassoDoProspect,
  type PassoSalvavel,
} from "./prospect.presenter";
import {
  useAnexarPeloLinkMutation,
  useAtividadesDoProspectQuery,
  usePreencherPeloLinkMutation,
  useRelerFichaDoProspect,
} from "./prospect.queries";
import { useAnexosDoProspect } from "./use-anexos-do-prospect.hook";

export type FichaAbertaDoProspect = Extract<FichaDoProspectDto, { situacao: "aberta" }>;

const ERRO = "Não foi possível salvar agora. Tente novamente.";
const ERRO_DA_BUSCA = "Não foi possível buscar atividades. Tente novamente.";

export function useProspect(token: string, ficha: FichaAbertaDoProspect) {
  const [situacao, setSituacao] = useState<FichaDoProspectDto["situacao"]>("aberta");
  const [aceitou, setAceitou] = useState(ficha.aceitou);
  const [declarou, aoDeclarar] = useState(false);
  const [passo, setPasso] = useState<PassoDoProspect>(() =>
    ficha.nome ? "empresa" : "identificacao",
  );
  const [identificacao, setIdentificacao] = useState({
    nome: ficha.nome ?? "",
    contato: ficha.contato ?? "",
  });
  const [dados, setDados] = useState<DadosDaFicha>(() => dadosIniciais(ficha.passos));
  const [sujos, setSujos] = useState<ReadonlySet<PassoSalvavel>>(new Set());
  const [documentos, setDocumentos] = useState(ficha.documentos);
  const [escolhidas, setEscolhidas] = useState(() => atividadesSalvas(ficha.passos));
  const [ocupado, setOcupado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [erroNoAnexo, setErroNoAnexo] = useState(false);
  const [tocados, setTocados] = useState<ReadonlySet<string>>(new Set());
  const [termo, aoMudarTermo] = useState("");
  const refDoPasso = useRef<HTMLDivElement>(null);
  const telaAtual = `${aceitou}:${passo}`;
  const telaAnterior = useRef(telaAtual);
  const termoAdiado = useTermoDeBuscaAdiado(termo);
  const buscaLigada = termoAdiado.length >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA;

  useEffect(() => {
    if (telaAnterior.current === telaAtual) return;
    telaAnterior.current = telaAtual;
    refDoPasso.current?.focus();
  }, [telaAtual]);

  const busca = useAtividadesDoProspectQuery(token, termoAdiado, buscaLigada);
  const reler = useRelerFichaDoProspect(token);
  const preencher = usePreencherPeloLinkMutation();
  const anexacao = useAnexarPeloLinkMutation();

  const recarregar = async () => {
    const lida = await reler();
    if (!lida.ok) return;
    if (lida.data.situacao !== "aberta") {
      setSituacao(lida.data.situacao);
      return;
    }
    setDocumentos(lida.data.documentos);
    setEscolhidas(atividadesSalvas(lida.data.passos));
  };

  const conferir = async (resultado: ActionResult<null>): Promise<boolean> => {
    if (resultado.ok) return true;
    setErro(resultado.error.message || ERRO);
    if (["NOT_FOUND", "CONFLICT"].includes(resultado.error.code)) await recarregar();
    return false;
  };

  const executar = async (
    marcar: (ativo: boolean) => void,
    operacao: () => Promise<boolean>,
    noAnexo = false,
  ): Promise<boolean> => {
    marcar(true);
    setErro(undefined);
    setErroNoAnexo(noAnexo);
    try {
      return await operacao();
    } catch (falha) {
      console.error("Falha no preenchimento pelo link", falha);
      setErro(mensagemDaFalha(falha));
      return false;
    } finally {
      marcar(false);
    }
  };

  const salvarSujos = async (): Promise<boolean> => {
    const identificado = identificacao.nome.trim() !== "" && identificacao.contato.trim() !== "";
    for (const alvo of sujos) {
      if (alvo === "identificacao" && !identificado) continue;
      const entrada =
        alvo === "identificacao"
          ? { token, acao: "identificar", ...identificacao }
          : {
              token,
              acao: "salvar_passo",
              passo: alvo,
              dados: dadosDoPassoDoProspect(alvo, dados),
            };
      desmarcar(alvo);
      let salvo = false;
      try {
        salvo = await conferir(await preencher.mutateAsync(entrada));
      } finally {
        if (!salvo) marcarSujo(alvo);
      }
      if (!salvo) return false;
    }
    return true;
  };

  const marcarSujo = (alvo: PassoSalvavel) => setSujos((atual) => new Set(atual).add(alvo));

  const desmarcar = (alvo: PassoSalvavel) =>
    setSujos((atual) => new Set([...atual].filter((passoSujo) => passoSujo !== alvo)));

  const irPara = async (destino: PassoDoProspect) => {
    if (destino === passo) return;
    if (await executar(setOcupado, salvarSujos)) setPasso(destino);
  };

  const aceitar = () =>
    void executar(setOcupado, async () => {
      const aceito = await conferir(
        await preencher.mutateAsync({ token, acao: "aceitar", declaraAutorizacao: declarou }),
      );
      if (aceito) setAceitou(true);
      return aceito;
    });

  const atividade = (
    entrada:
      | { acao: "atribuir_atividade"; cnae: string; principal: boolean }
      | { acao: "remover_atividade"; cnae: string },
  ) =>
    void executar(setOcupado, async () => {
      const feito = await conferir(await preencher.mutateAsync({ token, ...entrada }));
      if (feito) await recarregar();
      return feito;
    });

  const anexos = useAnexosDoProspect({
    tipo: ficha.tipo,
    documentos,
    socios: sociosParaDocumento(dados.socios.socios),
    recusar: (mensagem) => {
      setErro(mensagem);
      setErroNoAnexo(true);
    },
    enviarArquivo: (campos) =>
      void executar(
        setOcupado,
        async () => {
          if (!(await salvarSujos())) return false;
          const formulario = new FormData();
          formulario.set("token", token);
          for (const [nome, valor] of Object.entries(campos)) formulario.set(nome, valor);
          const feito = await conferir(await anexacao.mutateAsync(formulario));
          if (feito) await recarregar();
          return feito;
        },
        true,
      ),
  });

  const enviar = () =>
    void executar(setEnviando, async () => {
      if (!(await salvarSujos())) return false;
      const feito = await conferir(await preencher.mutateAsync({ token, acao: "enviar" }));
      if (feito) setSituacao("recebida");
      return feito;
    });

  const ordem = PASSOS_DO_PROSPECT.map(([id]) => id);
  const posicao = ordem.indexOf(passo);
  const anterior = ordem[posicao - 1];
  const proximo = ordem[posicao + 1];
  const pendencias = pendenciasDoProspect(identificacao, dados);

  return {
    situacao,
    aceitou,
    consentimento: { declarou, aoDeclarar, aceitando: ocupado, aoAceitar: aceitar, erro },
    passo,
    progresso: `Passo ${posicao + 1} de ${ordem.length}: ${PASSOS_DO_PROSPECT[posicao]![1]}`,
    refDoPasso,
    identificacao,
    errosDaIdentificacao: errosDaIdentificacao(identificacao, tocados),
    errosDaEmpresa: errosDaEmpresa(
      dados.empresa,
      tocados as ReadonlySet<CampoObrigatorioDaEmpresa>,
    ),
    aoSairDoCampo: (campo: "nome" | "contato" | CampoObrigatorioDaEmpresa) =>
      setTocados((atual) => new Set(atual).add(campo)),
    mudarIdentificacao: (parcial: Partial<typeof identificacao>) => {
      setIdentificacao((atual) => ({ ...atual, ...parcial }));
      marcarSujo("identificacao");
    },
    dados,
    mudar: <P extends Exclude<PassoSalvavel, "identificacao"> & PassoComDados>(
      alvo: P,
      parcial: Partial<DadosDaFicha[P]>,
    ) => {
      setDados((atual) => ({ ...atual, [alvo]: { ...atual[alvo], ...parcial } }));
      marcarSujo(alvo);
    },
    atividades: {
      termo,
      aoMudarTermo,
      aoFecharBusca: () => aoMudarTermo(""),
      buscando: busca.isFetching,
      resultados: buscaLigada ? (busca.data ?? []) : [],
      escolhidas,
      ocupado,
      erro: busca.isError ? ERRO_DA_BUSCA : undefined,
      aoDefinirPrincipal: (cnae: string) =>
        atividade({ acao: "atribuir_atividade", cnae, principal: true }),
      aoAdicionarSecundaria: (cnae: string) =>
        atividade({ acao: "atribuir_atividade", cnae, principal: false }),
      aoRemover: (cnae: string) => atividade({ acao: "remover_atividade", cnae }),
    },
    ...anexos,
    pendencias,
    podeEnviar: pendencias.length === 0,
    ehRevisao: passo === "revisao",
    irPara,
    aoVoltar: anterior ? () => void irPara(anterior) : undefined,
    aoAvancar: proximo ? () => void irPara(proximo) : undefined,
    enviar,
    ocupado,
    enviando,
    erro: erroNoAnexo ? undefined : erro,
    erroDoAnexo: erroNoAnexo ? erro : undefined,
  };
}
