import type { Hero, Row } from "./model";
export const standard = [
  "Голова",
  "Плечи",
  "Тело",
  "Пояс",
  "Ноги",
  "Шея",
  "Спина",
  "Кисти",
  "Кольцо",
  "Ступни",
  "Правая рука",
  "Левая рука",
];
const aliases: Record<string, string> = {
  Броня: "Тело",
  Оружие: "Правая рука",
  Щиты: "Левая рука",
  Щит: "Левая рука",
  Шлем: "Голова",
  Обувь: "Ступни",
  Перчатки: "Кисти",
};
export const canonicalSlot = (name: string) =>
  Object.hasOwn(aliases, name.trim()) ? aliases[name.trim()] : name.trim();
export const slotOf = (r: Row) => canonicalSlot(r.slot);
export const slotNames = (h: Hero) => [
  ...new Set([
    ...standard,
    ...h.extraSlots,
    ...h.rows
      .filter((r) => r.kind === "Инвентарь")
      .map(slotOf)
      .filter(Boolean),
  ]),
];
export const suitable = (r: Row, s: string) =>
  !slotOf(r) ||
  slotOf(r) === s ||
  [s, slotOf(r)].every((k) => k.startsWith("Кольцо")) ||
  [s, slotOf(r)].every((k) => k.endsWith(" рука"));
export function equip(h: Hero, id: string, slot: string, replace = false) {
  const r = h.rows.find((a) => a.kind === "Инвентарь" && a.id === id);
  if (!r || r.qty <= 0) throw Error("Предмет закончился");
  if (replace)
    for (const other of h.rows)
      if (other.kind === "Инвентарь" && slotOf(other) === slot)
        other.on = false;
  r.slot = slot;
  r.on = true;
}
