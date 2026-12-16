// Расстановка пробелов не должна склеивать разные лексемы или разбивать <= и !=.
export function spaced(input: string) {
  if (/^[+-]?\d+\.?\d*e[+-]?\d+$/i.test(input.trim())) return input.trim();
  const tokens =
    input.match(
      /\[[a-z_]\w*(?:\.base)?\]|\d+(?:\.\d+)?|\.\d+|[a-z]+|<=|>=|==|!=|&&|\|\||\S/gi,
    ) ?? [];
  let out = "",
    operand = true,
    tight = true;
  for (const t of tokens) {
    const unary = operand && ["+", "-", "!"].includes(t);
    const fn = t === "(" && /[a-z]$/i.test(out);
    if (!tight && !fn && t !== ")" && t !== ",") out += " ";
    out += t;
    tight = unary || t === "(";
    operand = /^(?:[+\-*/!(,<>]|<=|>=|==|!=|&&|\|\|)$/.test(t);
  }
  return out;
}
export function inferRule(text: string, standard: string) {
  const value = text.trim();
  if (spaced(value) === spaced(standard)) return undefined;
  return {
    mode: value && Number.isFinite(Number(value)) ? "Число" : "Формула",
    value,
  };
}
