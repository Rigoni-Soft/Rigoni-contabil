import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegisterReturn,
} from "react-hook-form";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoCancelar,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { CampoDeCnpj } from "@/presentation/components/molecules/campo-de-cnpj.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { TAMANHO_MAXIMO_DE_EMAIL } from "@/shared/kernel/email";

type Campo = "empresa" | "cnpj" | "email";
type Valores = Record<Campo, string>;

type DadosDoClienteFormProps = {
  campos: Record<"empresa" | "email", UseFormRegisterReturn>;
  control: Control<Valores>;
  errors: FieldErrors<Valores>;
  regime: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  onCancelar: () => void;
  pendente: boolean;
  oculto?: boolean;
  erroServidor?: string;
  sucesso?: boolean;
  somenteLeitura?: boolean;
};

export function DadosDoClienteForm({
  campos,
  control,
  errors,
  regime,
  onSubmit,
  onCancelar,
  pendente,
  oculto,
  erroServidor,
  sucesso,
  somenteLeitura = false,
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
          readOnly={pendente || somenteLeitura}
          visualizacao={somenteLeitura}
          {...campos.empresa}
        />
        <Controller
          control={control}
          name="cnpj"
          render={({ field: { onChange, onBlur, value, name, ref } }) => (
            <CampoDeCnpj
              id="dados-cnpj"
              obrigatorio
              ref={ref}
              name={name}
              value={value}
              erro={errors.cnpj?.message}
              readOnly={pendente || somenteLeitura}
              visualizacao={somenteLeitura}
              onChange={onChange}
              onBlur={onBlur}
            />
          )}
        />
        <CampoDeTexto id="dados-regime" rotulo="Regime" value={regime} readOnly disabled />
        <CampoDeTexto
          id="dados-email"
          rotulo="E-mail do Cliente"
          type="email"
          autoComplete="off"
          maxLength={TAMANHO_MAXIMO_DE_EMAIL}
          erro={errors.email?.message}
          readOnly={pendente || somenteLeitura}
          visualizacao={somenteLeitura}
          {...campos.email}
        />
      </Grade>
      {!somenteLeitura && (
        <Linha espaco={2} quebra>
          <BotaoSalvar
            type="submit"
            ocupado={pendente}
            rotulo="Salvar dados"
            rotuloOcupado="Salvando…"
          />
          <BotaoCancelar onClick={onCancelar} bloqueado={pendente} />
        </Linha>
      )}
      {erroServidor && <FieldError>{erroServidor}</FieldError>}
      {sucesso && <AvisoDeStatus tipo="sucesso" legivel texto="Dados do Cliente atualizados." />}
    </Pilha>
  );
}
