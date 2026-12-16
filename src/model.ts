import { z } from "zod";
import { calc } from "./engine";
import { groups, defaults, pool, names, kinds } from "./system";
export const id = () => crypto.randomUUID() as string;
const key = z.string().regex(/^[A-Z_]\w*$/);
const label = z.string().trim().min(1);
const number = z.number(),
  str = z.string(),
  flag = z.boolean();
const mod = z.object({
  id: label,
  name: str,
  desc: str,
  target: key,
  value: str,
  on: flag,
  source: str,
});
const row = z.object({
  id: label,
  kind: z.enum(kinds),
  name: label,
  desc: str,
  category: str,
  icon: str,
  image: str.regex(
    /^(?:data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+)?$/,
  ),
  consumable: flag,
  qty: number,
  weight: number,
  price: number,
  fav: flag,
  on: flag,
  slot: str,
  mods: z.array(mod),
  details: z.record(str, str),
  cost: z.record(key, number.nonnegative()),
  duration: str,
  left: number,
  uses: number,
  max: number,
  cool: number,
  wait: number,
  links: z.array(str),
});
export type Row = z.infer<typeof row>;
export function entry(kind: Row["kind"], name: string): Row {
  return {
    id: id(),
    kind,
    name,
    desc: "",
    category: "",
    icon: "",
    image: "",
    consumable: false,
    qty: 1,
    weight: 0,
    price: 0,
    fav: false,
    on: kind === "Эффекты",
    slot: "",
    mods: [],
    details: {},
    cost: {},
    duration: "Вручную",
    left: 0,
    uses: 0,
    max: 0,
    cool: 0,
    wait: 0,
    links: [],
  };
}
const numeric = z.record(key, number);
export const schema = z.object({
  schemaVersion: z.literal(5),
  wallet: z.object({
    copper: number,
    silver: number,
    gold: number,
    previous: z
      .object({ currency: label, balance: z.number().int().nonnegative() })
      .optional(),
  }),
  extraSlots: z.array(label),
  categories: z.array(str),
  confirmUse: flag,
  system: z.literal("shelter"),
  id: z.uuid(),
  name: label,
  profile: z.record(str, str),
  portrait: str.regex(
    /^(?:data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+)?$/,
  ),
  base: numeric,
  current: numeric,
  temp: numeric,
  minimum: numeric,
  cap: flag,
  two: flag,
  auto: flag,
  tick: flag,
  spend: number,
  rest: number,
  check: str,
  custom: z.record(
    key,
    z.object({
      name: label,
      desc: str,
      type: str,
      color: str,
      icon: str,
      parent: str,
      hidden: flag,
    }),
  ),
  rules: z.record(key, z.object({ mode: str, value: str })),
  mods: z.array(mod),
  rows: z.array(row),
  round: number,
  main: flag,
  bonus: flag,
  log: z.array(str),
  rolls: z.array(str),
  created: number,
  updated: number,
  rev: number,
  blocks: z.array(str),
  hidden: z.array(str),
});
export type Hero = z.infer<typeof schema>;
export function create(name: string): Hero {
  const h: Hero = {
    schemaVersion: 5,
    wallet: { copper: 0, silver: 0, gold: 0 },
    extraSlots: [],
    categories: [],
    confirmUse: false,
    system: "shelter",
    id: id(),
    name,
    profile: {},
    portrait: "",
    base: Object.fromEntries(Object.keys(groups).map((k, i) => [k, pool[i]])),
    current: { HP: 0, MP: 0, SAN: 0, RES: 0, ARMOR: 0 },
    temp: {},
    minimum: { HP: 0, MP: 0, ARMOR: 0 },
    cap: false,
    two: false,
    auto: true,
    tick: true,
    spend: 1,
    rest: 2,
    check: "1d20",
    custom: {},
    rules: {},
    mods: [],
    rows: [],
    round: 0,
    main: false,
    bonus: false,
    log: [],
    rolls: [],
    created: Date.now(),
    updated: Date.now(),
    rev: 0,
    blocks: ["Показатели", "Характеристики", "Состояния", "Избранное"],
    hidden: [],
  };
  const { get } = engine(h);
  for (const k of Object.keys(h.current)) h.current[k] = get(k + "_MAX");
  return h;
}
export function engine(h: Hero) {
  const title = { ...names },
    forms = { ...defaults },
    base = { ...h.base };
  if (h.two) forms.RES_MAX = "[ENDURANCE.BASE]+2";
  for (const [k, v] of Object.entries(h.custom)) {
    title[k] = v.name;
    if (v.parent) forms[k] = "[" + v.parent + "]+[" + k + ".BASE]";
  }
  for (const [g, list] of Object.entries(groups))
    for (const k of Object.keys(list)) {
      base[k] ??= 0;
      forms[k] = "[" + g + "]+[" + k + ".BASE]";
    }
  for (const k of Object.keys(h.current)) {
    title[k + "_MAX"] = title[k] + " · максимум";
    forms[k + "_MAX"] ??= "0";
  }
  for (const k of Object.keys(base)) {
    title[k + ".BASE"] = title[k] + " · база";
    forms[k] ??= "[" + k + ".BASE]";
  }
  const active = h.rows.filter(
    (r) =>
      r.on && r.kind !== "Заметки" && (r.kind !== "Инвентарь" || r.qty > 0),
  );
  const mods = [...h.mods, ...active.flatMap((r) => r.mods)].filter(
    (m) => m.on,
  );
  const cache = new Map<string, number>(),
    path: string[] = [];
  function get(k: string): number {
    if (cache.has(k)) return cache.get(k)!;
    if (path.includes(k)) throw Error("Цикл " + [...path, k].join(" → "));
    if (path.length > 60) throw Error("Слишком много зависимостей");
    if (!Object.hasOwn(title, k)) throw Error("Нет переменной [" + k + "]");
    if (k.endsWith(".BASE")) return base[k.slice(0, -5)] ?? 0;
    if (Object.hasOwn(h.current, k)) return h.current[k];
    path.push(k);
    try {
      const rule = h.rules[k];
      let value =
        rule?.mode === "Число"
          ? Number(rule.value)
          : calc(
              rule?.mode === "Формула" ? rule.value : (forms[k] ?? "0"),
              get,
            );
      for (const m of mods) if (m.target === k) value += calc(m.value, get);
      if (!Number.isFinite(value)) throw Error("Недопустимое значение " + k);
      cache.set(k, value);
      return value;
    } finally {
      path.pop();
    }
  }
  return { get, title, forms, mods };
}
export function validate(h: Hero) {
  const ids = [...h.rows, ...h.mods, ...h.rows.flatMap((r) => r.mods)].map(
    (r) => r.id,
  );
  if (new Set(ids).size !== ids.length) throw Error("Повтор идентификатора");
  for (const k of Object.keys(groups))
    if (!(k in h.base)) throw Error("Нет " + k);
  for (const k of ["HP", "MP", "SAN", "RES", "ARMOR"])
    if (!(k in h.current)) throw Error("Нет " + k);
  for (const k of Object.keys(h.custom))
    if (k in names || k in defaults || k.endsWith("_MAX"))
      throw Error("Ключ занят");
  const { get, title } = engine(h);
  Object.keys(title).forEach(get);
  for (const k of Object.keys(h.current))
    if (!["HP", "MP", "SAN", "RES", "ARMOR"].includes(k) && !h.custom[k])
      throw Error("Некорректный ресурс " + k);
  for (const k of Object.keys(h.base))
    if (
      !groups[k] &&
      !Object.values(groups).some((g) => Object.hasOwn(g, k)) &&
      !h.custom[k]
    )
      throw Error("Некорректная база " + k);
  for (const m of [...h.mods, ...h.rows.flatMap((r) => r.mods)]) {
    if (!(m.target in title) || m.target in h.current)
      throw Error("Нет цели " + m.target);
    if (!m.on || !h.mods.includes(m)) calc(m.value, get);
  }

  for (const r of h.rows)
    for (const k of Object.keys(r.cost))
      if (!(k in h.current)) throw Error("Нет ресурса " + k);
  return h;
}
export function change(h: Hero, k: string, n: number) {
  if (!(k in h.current)) throw Error("Нет ресурса " + k);
  h.current[k] = Math.max(
    h.minimum[k] ?? -Infinity,
    Math.min(h.cap ? engine(h).get(k + "_MAX") : Infinity, n),
  );
}
export function useRow(h: Hero, r: Row) {
  if (r.kind === "Инвентарь") {
    if (!r.consumable) throw Error("Это не расходник");
    if (r.qty < 1) throw Error("Предмет закончился");
    r.qty--;
    if (!r.qty) r.on = false;
  }
  if (r.kind === "Способности") {
    if (r.wait || (r.max && r.uses <= 0)) throw Error("Способность недоступна");
    if (h.auto)
      for (const [k, v] of Object.entries(r.cost)) {
        if (h.current[k] - v < (h.minimum[k] ?? -Infinity))
          throw Error("Недостаточно ресурса " + k);
        change(h, k, h.current[k] - v);
      }
    if (r.max) r.uses--;
    r.wait = r.cool;
    for (const x of h.rows)
      if (r.links.includes(x.id) && x.kind === "Эффекты") x.on = true;
  }
}
export function round(h: Hero, end = false) {
  if (end) {
    h.round = 0;
    for (const r of h.rows)
      if (r.duration === "До конца боя" && h.tick) r.on = false;
    if (h.auto) h.current.RES = engine(h).get("RES_MAX");
  } else {
    if (h.round && h.auto) change(h, "RES", h.current.RES - h.spend);
    if (h.round && h.tick)
      for (const r of h.rows) {
        if (r.wait > 0) r.wait--;
        if (r.on && r.duration === "Раунды" && --r.left <= 0) {
          r.left = 0;
          r.on = false;
        }
      }
    h.round++;
  }
  h.main = h.bonus = false;
}
export function migrate(raw: unknown) {
  if (!raw || typeof raw !== "object" || !("schemaVersion" in raw)) return raw;
  const v = raw.schemaVersion;
  if (v === 4) {
    const previous = "wallet" in raw ? raw.wallet : undefined;
    return {
      ...raw,
      schemaVersion: 5,
      wallet: {
        copper: 0,
        silver: 0,
        gold: 0,
        ...(previous &&
        typeof previous === "object" &&
        "balance" in previous &&
        previous.balance !== 0
          ? { previous }
          : {}),
      },
    };
  }
  if (v !== 1 && v !== 2 && v !== 3) return raw;
  return {
    ...raw,
    schemaVersion: 5,
    ...(v < 3 ? { extraSlots: [] } : {}),
    ...(v === 1 ? { categories: [], confirmUse: false } : {}),
    wallet: { copper: 0, silver: 0, gold: 0 },
    rows:
      "rows" in raw && Array.isArray(raw.rows)
        ? raw.rows.map((r) => ({ ...r, consumable: false }))
        : undefined,
  };
}
export function decode(data: unknown) {
  const list = z
    .array(z.preprocess(migrate, schema))
    .min(1)
    .parse(Array.isArray(data) ? data : [data])
    .map(validate);
  if (new Set(list.map((h) => h.id)).size !== list.length)
    throw Error("Повтор персонажа");
  return list;
}
