const ops: Record<string, number> = {
  "||": 1,
  "&&": 2,
  "==": 3,
  "!=": 3,
  "<": 4,
  ">": 4,
  "<=": 4,
  ">=": 4,
  "+": 5,
  "-": 5,
  "*": 6,
  "/": 6,
};
const functions: Record<string, [(...n: number[]) => number, number]> = {
  abs: [Math.abs, 1],
  round: [Math.round, 1],
  floor: [Math.floor, 1],
  ceil: [Math.ceil, 1],
  min: [Math.min, 0],
  max: [Math.max, 0],
  if: [(c, a, b) => (c ? a : b), 3],
  clamp: [(a, b, c) => Math.min(c, Math.max(a, b)), 3],
};
export function calc(
  input: string,
  lookup: (s: string) => number = () => {
    throw Error("Нет переменной");
  },
) {
  if (input.length > 1024) throw Error("Слишком длинная формула");
  const tokens =
    input.match(
      /\[[a-z_]\w*(?:\.base)?\]|\d+(?:\.\d+)?|\.\d+|[a-z]+|<=|>=|==|!=|&&|\|\||\S/gi,
    ) ?? [];
  if (tokens.length > 220) throw Error("Слишком сложная формула");
  let i = 0;
  function need(t: string) {
    if (tokens[i++] !== t) throw Error("Ожидается " + t);
  }
  type Expr = () => number;
  function parse(level = 1): Expr {
    const t = tokens[i++];
    let left: Expr;
    if (!t) throw Error("Не хватает значения");
    if (t === "(") {
      left = parse();
      need(")");
    } else if (["-", "+", "!"].includes(t)) {
      const n = parse(7);
      left = () => (t === "-" ? -n() : t === "!" ? +!n() : n());
    } else if (t.startsWith("[")) {
      const v = lookup(t.slice(1, -1).toUpperCase());
      left = () => v;
    } else if (Number.isFinite(+t)) left = () => +t;
    else if (Object.hasOwn(functions, t)) {
      need("(");
      const args = [parse()];
      while (tokens[i] === ",") {
        i++;
        args.push(parse());
      }
      need(")");
      const [fn, count] = functions[t];
      if (count && args.length !== count)
        throw Error("Проверьте аргументы " + t);
      left = () =>
        t === "if"
          ? args[0]()
            ? args[1]()
            : args[2]()
          : fn(...args.map((a) => a()));
    } else throw Error("Неизвестный символ или функция " + t);
    while (ops[tokens[i]] >= level) {
      const op = tokens[i++],
        a = left,
        b = parse(ops[op] + 1);
      left = () => {
        const x = a();
        if (op === "&&" && !x) return 0;
        if (op === "||" && x) return 1;
        const y = b();
        if (op === "/" && !y) throw Error("Деление на ноль");
        return (
          {
            "+": x + y,
            "-": x - y,
            "*": x * y,
            "/": x / y,
            "<": +(x < y),
            ">": +(x > y),
            "<=": +(x <= y),
            ">=": +(x >= y),
            "==": +(x === y),
            "!=": +(x !== y),
            "&&": +!!y,
            "||": +!!y,
          } as Record<string, number>
        )[op];
      };
    }
    return () => {
      const n = left();
      if (!Number.isFinite(n)) throw Error("Число вне диапазона");
      return n;
    };
  }
  const result = parse();
  if (i !== tokens.length) throw Error("Лишний символ " + tokens[i]);
  return result();
}
export function roll(
  input: string,
  get: (k: string) => number,
  rng = Math.random,
) {
  if (input.length > 1024) throw Error("Слишком длинная формула");
  const dice: number[] = [];
  const expanded = input.replace(
    /(\d*)[dк](100|20|12|10|8|6|4)(?!\d)/gi,
    (_, n, s) => {
      const count = +(n || 1);
      if (count < 1 || dice.length + count > 100)
        throw Error("От 1 до 100 кубов");
      let total = 0;
      for (let j = 0; j < count; j++) {
        const v = 1 + Math.floor(rng() * +s);
        dice.push(v);
        total += v;
      }
      return String(total);
    },
  );
  const total = calc(expanded, get);
  return { dice, total, bonus: total - dice.reduce((a, b) => a + b, 0) };
}
