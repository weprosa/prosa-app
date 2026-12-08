/** Parâmetros repetidos usam o primeiro valor, preservando o contrato de uma string. */
export function paramString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Ausência, texto vazio ou número não finito não viram dados de perfil. */
export function paramNumber(value: string | string[] | undefined): number | undefined {
  const text = paramString(value)?.trim();
  if (!text) return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
}
