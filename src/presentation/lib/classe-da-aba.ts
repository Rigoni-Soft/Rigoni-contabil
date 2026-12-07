import { cn } from "@/presentation/lib/utils";

export const classeDaAba = (ativa: boolean) =>
  cn(
    "-mb-px border-b-2 px-3 py-2 text-sm font-medium pointer-coarse:min-h-11",
    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    ativa
      ? "border-primary text-primary"
      : "border-transparent text-muted-foreground hover:text-foreground",
  );
