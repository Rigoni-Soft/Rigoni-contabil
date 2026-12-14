import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import { useTermoDeBuscaAdiado } from "@/presentation/view-models/busca/use-termo-de-busca-adiado.hook";
import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import {
  documentosDaFicha,
  sociosParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import {
  dadosIniciais,
  errosDaEmpresa,
  type CampoObrigatorioDaEmpresa,
  type DadosDaFicha,
  type PassoComDados,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import {
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { SETOR_ADM } from "@/shared/kernel/setores";
import { TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

import {
  abrirLinkDoProspectAction,
  anexarPeloLinkAction,
  buscarAtividadePeloLinkAction,
  preencherPeloLinkAction,
} from "./prospect.actions";
import {
  atividadeDoProspect,
  atividadesSalvas,
  dadosDoPassoDoProspect,
  documentosDoProspect,
  errosDaIdentificacao,
  PASSOS_DO_PROSPECT,
  pendenciasDoProspect,
  type PassoDoProspect,
  type PassoSalvavel,
} from "./prospect.presenter";

export type FichaAbertaDoProspect = Extract<FichaDoProspectDto, { situacao: "aberta" }>;

const ERRO = "Não foi possível salvar agora. Tente novamente.";
const ERRO_DA_BUSCA = "Não foi possível buscar atividades. Tente novamente.";
const COMO_O_ADM = { papel: "funcionario", setor: SETOR_ADM };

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
  const [rotuloAvulso, setRotuloAvulso] = useState("");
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

  const busca = useQuery({
    queryKey: ["prospect", "atividades", termoAdiado],
    queryFn: async () => {
      const resultado = await buscarAtividadePeloLinkAction({ token, termo: termoAdiado });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data.map(atividadeDoProspect);
    },
    enabled: buscaLigada,
    staleTime: 30_000,
  });

  const recarregar = async () => {
    const lida = await abrirLinkDoProspectAction({ token });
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
        salvo = await conferir(await preencherPeloLinkAction(entrada));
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
        await preencherPeloLinkAction({ token, acao: "aceitar", declaraAutorizacao: declarou }),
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
      const feito = await conferir(await preencherPeloLinkAction({ token, ...entrada }));
      if (feito) await recarregar();
      return feito;
    });

  const anexar = (
    categoria: string,
    arquivo: File,
    extra: { socioRef?: string; rotulo?: string } = {},
  ) => {
    const jaNaFicha = documentos.reduce((total, doc) => total + doc.tamanhoEmBytes, 0);
    const validacao = validarDocumentoDaFicha(arquivo.type, arquivo.size, jaNaFicha);
    if (validacao.erro) {
      setErro(validacao.erro);
      setErroNoAnexo(true);
      return;
    }
    void executar(
      setOcupado,
      async () => {
        if (!(await salvarSujos())) return false;
        const formulario = new FormData();
        formulario.set("token", token);
        formulario.set("categoria", categoria);
        if (extra.socioRef) formulario.set("socioRef", extra.socioRef);
        if (extra.rotulo) formulario.set("rotulo", extra.rotulo);
        formulario.set("arquivo", arquivo);
        const feito = await conferir(await anexarPeloLinkAction(formulario));
        if (feito) await recarregar();
        return feito;
      },
      true,
    );
  };

  const enviar = () =>
    void executar(setEnviando, async () => {
      if (!(await salvarSujos())) return false;
      const feito = await conferir(await preencherPeloLinkAction({ token, acao: "enviar" }));
      if (feito) setSituacao("recebida");
      return feito;
    });

  const arquivos = documentosDaFicha(
    documentosDoProspect(documentos),
    sociosParaDocumento(dados.socios.socios),
    { anexar, remover: () => undefined, removivel: false },
  );
  const daEmpresa = arquivos.grupos
    .map((grupo) => ({
      ...grupo,
      linhas: grupo.linhas.filter(
        ({ chave }) =>
          ehCategoriaDeDocumento(chave) &&
          podeAnexarDocumentoNaFicha(COMO_O_ADM, chave, ficha.tipo),
      ),
    }))
    .filter((grupo) => grupo.linhas.length > 0);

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
    documentosDosSocios: arquivos.socios,
    documentosDaEmpresa: daEmpresa,
    avulso: {
      linhas: arquivos.avulsos,
      rotulo: rotuloAvulso,
      aoMudarRotulo: setRotuloAvulso,
      aoEscolher: (arquivo: File) => {
        anexar("outros", arquivo, { rotulo: rotuloAvulso.trim() });
        setRotuloAvulso("");
      },
    },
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
