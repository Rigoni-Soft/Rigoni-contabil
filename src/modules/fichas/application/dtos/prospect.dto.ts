export type DocumentoDoProspectDto = {
  categoria: string;
  socioRef: string | null;
  rotulo: string | null;
  versao: number;
  nomeDoArquivo: string;
  tamanhoEmBytes: number;
};

export type FichaDoProspectDto =
  | { situacao: "indisponivel" }
  | { situacao: "recebida" }
  | {
      situacao: "aberta";
      tipo: string;
      aceitou: boolean;
      nome: string;
      contato: string;
      passos: Record<string, Record<string, unknown>>;
      documentos: DocumentoDoProspectDto[];
    };
