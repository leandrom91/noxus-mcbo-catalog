export function stripInternalCodeFromText(text: string): string {
  return text
    .replace(/\s*·\s*Código\s+[^\s·]+/gi, "")
    .replace(/\s*Código de referencia(?:\s+en inventario)?:\s*[^.\n]+\.?/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
