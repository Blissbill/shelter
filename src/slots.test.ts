import { test, expect } from "vitest";
import { create, decode, entry, engine } from "./model";
import { equip, slotOf, slotNames } from "./slots";
test("version 2 retains old slot labels and unassigned equipment", () => {
  const h = create("Свен"),
    a = entry("Инвентарь", "Латы"),
    b = entry("Инвентарь", "Знак");
  a.slot = "Броня";
  a.on = b.on = true;
  h.rows.push(a, b);
  const legacy = { ...h, schemaVersion: 2, extraSlots: undefined };
  const [restored] = decode(legacy);
  expect(restored.extraSlots).toEqual([]);
  expect(restored.rows).toEqual(h.rows);
  expect(slotOf(restored.rows[0])).toBe("Тело");
  expect(slotOf(restored.rows[1])).toBe("");
  expect(slotNames(restored)).toHaveLength(12);
});
test("replacement and moving equipment apply a single modifier", () => {
  const h = create("Свен"),
    a = entry("Инвентарь", "Латы"),
    b = entry("Инвентарь", "Кираса");
  for (const [r, n] of [
    [a, 4],
    [b, 2],
  ] as const)
    r.mods.push({
      id: r.id + "m",
      value: String(n),
      target: "BLOCK",
      on: true,
      source: r.id,
      name: "Блок",
      desc: "",
    });
  h.rows.push(a, b);
  equip(h, a.id, "Тело");
  expect(engine(h).get("BLOCK")).toBe(10);
  equip(h, b.id, "Тело", true);
  expect(a.on).toBe(false);
  expect(engine(h).get("BLOCK")).toBe(8);
  equip(h, b.id, "Плечи", true);
  expect(engine(h).get("BLOCK")).toBe(8);
  expect(h.rows).toHaveLength(2);
});
