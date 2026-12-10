"use client";

import { useState } from "react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { NavegacaoDoPasso } from "@/presentation/components/molecules/navegacao-do-passo.component";
import { PassoContatos } from "@/presentation/components/organisms/passo-contatos.component";
import { PassoEmpresa } from "@/presentation/components/organisms/passo-empresa.component";
import { PassoEndereco } from "@/presentation/components/organisms/passo-endereco.component";
import { PassoImovel } from "@/presentation/components/organisms/passo-imovel.component";
import { PassoSocios } from "@/presentation/components/organisms/passo-socios.component";
import { PassoValores } from "@/presentation/components/organisms/passo-valores.component";
import { RevisaoDaFicha } from "@/presentation/components/organisms/revisao-da-ficha.component";

import { useFichaDoContexto } from "./ficha.context";
import {
  errosDaEmpresa,
  PASSO_DA_REVISAO,
  PORTES,
  REGIMES_DA_FICHA,
  SITUACOES_DO_CORPO_DE_BOMBEIROS,
  TIPOS_DE_IMOVEL,
  type CampoObrigatorioDaEmpresa,
  type PassoDoAssistente,
} from "./ficha.presenter";

export function PassoDaFichaContainer() {
  const ficha = useFichaDoContexto();
  const { dados, mudar, passoAtual } = ficha;
  const [tocados, setTocados] = useState<ReadonlySet<CampoObrigatorioDaEmpresa>>(new Set());
  const navegacao = (
    <NavegacaoDoPasso
      aoVoltar={ficha.aoVoltar}
      aoAvancar={ficha.aoAvancar}
      salvando={ficha.salvando}
    />
  );

  if (passoAtual === PASSO_DA_REVISAO) {
    return (
      <RevisaoDaFicha
        pendencias={ficha.pendencias}
        podeEnviar={ficha.podeEnviar}
        enviando={ficha.enviando}
        enviada={ficha.enviada}
        erro={ficha.erro}
        aoIrParaPasso={(passoId) => void ficha.irPara(passoId as PassoDoAssistente)}
        aoEnviar={() => void ficha.enviar()}
        aoVoltar={() => ficha.aoVoltar?.()}
      />
    );
  }

  return (
    <Pilha espaco={4}>
      <Caixa como="fieldset" disabled={ficha.enviada} className="min-w-0">
        {passoAtual === "empresa" && (
          <PassoEmpresa
            valores={dados.empresa}
            regimes={REGIMES_DA_FICHA}
            portes={PORTES}
            erros={errosDaEmpresa(dados.empresa, tocados)}
            aoSair={(campo) => setTocados((atual) => new Set(atual).add(campo))}
            aoMudar={(parcial) => mudar("empresa", parcial)}
          />
        )}
        {passoAtual === "endereco" && (
          <PassoEndereco
            valores={dados.endereco}
            buscandoCep={ficha.buscandoCep}
            avisoDoCep={ficha.avisoDoCep}
            aoMudar={(parcial) => mudar("endereco", parcial)}
            aoBuscarCep={() => void ficha.buscarCep()}
          />
        )}
        {passoAtual === "imovel" && (
          <PassoImovel
            valores={dados.imovel}
            tiposDeImovel={TIPOS_DE_IMOVEL}
            situacoesDoCorpoDeBombeiros={SITUACOES_DO_CORPO_DE_BOMBEIROS}
            aoMudar={(parcial) => mudar("imovel", parcial)}
          />
        )}
        {passoAtual === "contatos" && (
          <PassoContatos
            valores={dados.contatos}
            aoMudar={(contatos) => mudar("contatos", { contatos })}
          />
        )}
        {passoAtual === "socios" && (
          <PassoSocios valores={dados.socios} aoMudar={(socios) => mudar("socios", { socios })} />
        )}
        {passoAtual === "valores" && (
          <PassoValores valores={dados.valores} aoMudar={(parcial) => mudar("valores", parcial)} />
        )}
      </Caixa>
      {ficha.erro && <AvisoDeStatus tipo="erro" legivel texto={ficha.erro} />}
      {navegacao}
    </Pilha>
  );
}
