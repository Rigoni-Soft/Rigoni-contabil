import type { FieldErrors, UseFormRegisterReturn } from "react-hook-form";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoCancelar,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";

type Campo = "empresa" | "cnpj" | "email";

type DadosDoClienteFormProps = {
  campos: Record<Campo, UseFormRegisterReturn>;
  errors: FieldErrors<Record<Campo, string>>;
  regime: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  onCancelar: () => void;
  pendente: boolean;
  oculto?: boolean;
  erroServidor?: string;
  sucesso?: boolean;
};

export function DadosDoClienteForm({
  campos,
  errors,
  regime,
  onSubmit,
  onCancelar,
  pendente,
  oculto,
  erroServidor,
  sucesso,
}: DadosDoClienteFormProps) {
  return (
    <Pilha
      espaco="formulario"
      como="form"
      aria-label="Dados do Cliente"
      onSubmit={onSubmit}
      noValidate
      className={oculto ? "rc-oculto-ate-hidratar" : undefined}
    >
      <Grade colunas="1>2>cabecalho" espaco={4}>
        <CampoDeTexto
          id="dados-empresa"
          rotulo="Empresa"
          obrigatorio
          erro={errors.empresa?.message}
          {...campos.empresa}
        />
        <CampoDeTexto
          id="dados-cnpj"
          rotulo="CNPJ"
          obrigatorio
          erro={errors.cnpj?.message}
          {...campos.cnpj}
        />
        <CampoDeTexto id="dados-regime" rotulo="Regime" value={regime} readOnly visualizacao />
        <CampoDeTexto
          id="dados-email"
          rotulo="E-mail do Cliente"
          type="email"
          erro={errors.email?.message}
          {...campos.email}
        />
      </Grade>
      <Linha espaco={2} quebra>
        <BotaoSalvar
          type="submit"
          ocupado={pendente}
          rotulo="Salvar dados"
          rotuloOcupado="Salvando…"
        />
        <BotaoCancelar onClick={onCancelar} bloqueado={pendente} />
      </Linha>
      {erroServidor && <FieldError>{erroServidor}</FieldError>}
      {sucesso && <AvisoDeStatus tipo="sucesso" legivel texto="Dados do Cliente atualizados." />}
    </Pilha>
  );
}
