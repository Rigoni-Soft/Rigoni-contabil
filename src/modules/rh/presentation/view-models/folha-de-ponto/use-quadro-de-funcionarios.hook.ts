import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { mensagemDaFalha } from "@/presentation/lib/mensagem-da-falha";
import type { FolhaDePontoDto } from "@/modules/rh/application/dtos/folha-de-ponto.dto";
import { rotuloDaCompetencia } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.presenter";
import type { ActionResult } from "@/shared/dtos/action-result.dto";

import {
  cadastrarEmpregadoAction,
  corrigirEmpregadoAction,
  definirEmpregadoAtivoAction,
  definirPadraoComissionadosAction,
  definirSemMovimentoAction,
} from "./folha-de-ponto.actions";
import {
  empregadoEmEdicao,
  hrefDaFolha,
  ID_DO_RESULTADO,
  JORNADA_PADRAO,
  lerEmpregadoDoFormulario,
  quadroDoEmpregado,
} from "./folha-de-ponto.presenter";

export function useQuadroDeFuncionarios(folha: FolhaDePontoDto) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const [erroDoNovo, setErroDoNovo] = useState<string>();
  const [chaveDoNovo, setChaveDoNovo] = useState(0);
  const [resultado, setResultado] = useState<string>();
  const escolhido = folha.selecionado?.empregado;

  useEffect(() => {
    if (resultado) document.getElementById(ID_DO_RESULTADO)?.focus();
  }, [resultado]);

  const executar = (
    acao: () => Promise<ActionResult<void>>,
    {
      cadastro = false,
      fecharEdicao,
    }: { cadastro?: boolean; fecharEdicao?: { resultado: string } } = {},
  ) =>
    iniciar(async () => {
      const falhar = cadastro ? setErroDoNovo : setErro;
      setErro(undefined);
      setErroDoNovo(undefined);
      setResultado(undefined);
      try {
        const resposta = await acao();
        if (!resposta.ok) return falhar(resposta.error.message);
        if (cadastro) setChaveDoNovo((c) => c + 1);
        if (fecharEdicao) {
          setResultado(fecharEdicao.resultado);
          return router.push(hrefDaFolha(folha.clienteId, { mes: folha.competencia }));
        }
        router.refresh();
      } catch (e) {
        console.error("Falha ao gravar o quadro de funcionários", e);
        falhar(mensagemDaFalha(e));
      }
    });

  return {
    empregados: quadroDoEmpregado(folha),
    emEdicao: empregadoEmEdicao(folha),
    padraoComissionados: folha.padraoComissionados,
    rotuloMes: rotuloDaCompetencia(folha.competencia),
    editavel: folha.podeEditar,
    pendente,
    erro,
    erroDoNovo,
    chaveDoNovo,
    resultado,
    novoHref: hrefDaFolha(folha.clienteId, { mes: folha.competencia }),
    onCadastrar: (campos: FormData) => {
      const lido = lerEmpregadoDoFormulario(campos);
      executar(
        () =>
          cadastrarEmpregadoAction({
            clienteId: folha.clienteId,
            nome: lido.nome,
            jornada: JORNADA_PADRAO,
            comissionado: lido.comissionado,
          }),
        { cadastro: true },
      );
    },
    onCorrigir: (campos: FormData) => {
      const lido = lerEmpregadoDoFormulario(campos);
      if (!escolhido) return;
      executar(() =>
        corrigirEmpregadoAction({
          empregadoId: escolhido.id,
          nome: lido.nome,
          jornada: escolhido.jornada,
          comissionado: lido.comissionado,
        }),
      );
    },
    onAtivo: (ativo: boolean) =>
      escolhido &&
      executar(() => definirEmpregadoAtivoAction({ empregadoId: escolhido.id, ativo }), {
        fecharEdicao: {
          resultado: ativo
            ? `${escolhido.nome}: readmissão registrada.`
            : `${escolhido.nome}: desligamento registrado.`,
        },
      }),
    onSemMovimento: (sem: boolean) =>
      escolhido &&
      executar(() =>
        definirSemMovimentoAction({
          empregadoId: escolhido.id,
          competencia: folha.competencia,
          sem,
        }),
      ),
    onPadrao: (comissionados: boolean) =>
      executar(() =>
        definirPadraoComissionadosAction({ clienteId: folha.clienteId, comissionados }),
      ),
  };
}
