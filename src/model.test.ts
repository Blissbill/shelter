import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import { calc, roll } from "./engine";
import { create, engine, decode, round, entry, useRow, change } from "./model";
import { save, snapshots, list } from "./db";
import { pool, groups } from "./system";
test("SHELTER", () => {
  const h = create("Свен");
  expect(Object.values(h.base)).toEqual(pool);
  expect(Object.values(groups).flatMap(Object.keys)).toHaveLength(30);
  h.base.INT = 6;
  h.base.TECHNOLOGY = 4;
  h.base.ENDURANCE = 2;
  h.base.VITALITY = 1;
  const { get } = engine(h);
  expect(get("TECHNOLOGY")).toBe(10);
  expect(get("TECHNOLOGY.BASE")).toBe(4);
  expect(get("HP_MAX")).toBe(14);
  expect(get("RES_MAX")).toBe(6);
  h.two = true;
  expect(engine(h).get("RES_MAX")).toBe(4);
});
test("functions", () => {
  expect(calc("if(1<2 && 2!=3,clamp(floor(3.9)*2,0,5),1/0)")).toBe(5);
  expect(calc("min(-1, -3) + abs(2)")).toBe(-1);
});
test.each(["1/0", "x()", "constructor(1)", "[XYZ]", "((3)", "1".repeat(1200)])(
  "invalid %s",
  (expr) => expect(() => calc(expr)).toThrow(),
);
test("dependencies", () => {
  const h = create("A");
  h.rules.INIT = { mode: "Формула", value: "[DEX]" };
  const r = entry("Инвентарь", "Кольцо");
  r.mods.push({
    id: "m",
    name: "",
    target: "INIT",
    on: true,
    value: "[CHA]",
    source: r.id,
    desc: "",
  });
  h.rows.push(r);
  expect(engine(h).get("INIT")).toBe(5);
  r.on = true;
  expect(engine(h).get("INIT")).toBe(8);
  h.rules.DEX = { mode: "Формула", value: "[INIT]" };
  expect(() => engine(h).get("DEX")).toThrow("DEX → INIT → DEX");
});
test("combat, duration, recovery", () => {
  const h = create("A"),
    r = entry("Эффекты", "Сон");
  r.left = 1;
  r.duration = "Раунды";
  h.rows.push(r);
  round(h);
  round(h);
  expect(r.on).toBe(false);
  expect(h.current.RES).toBe(1);
  round(h, true);
  expect(h.current.RES).toBe(2);
  change(h, "RES", -5);
  expect(h.current.RES).toBe(-5);
});
test("cost", () => {
  const h = create("A"),
    r = entry("Способности", "Вихрь");
  r.cost = { HP: 2, SAN: 1 };
  useRow(h, r);
  expect(h.current.HP).toBe(10);
  expect(h.current.SAN).toBe(1);
});
test("dice", () =>
  expect(
    roll(
      "2к6 + 1d4 + [DEX]",
      () => 3,
      () => 0,
    ),
  ).toEqual({ dice: [1, 1, 1], bonus: 3, total: 6 }));
test("migration v1", () => {
  const h = create("Свен");
  expect(decode({ ...h, schemaVersion: 1 })[0]).toEqual(h);
});
test("versioned backup", () => {
  const h = create("A");
  expect(decode(JSON.parse(JSON.stringify(h)))).toEqual([h]);
  expect(() => decode({ ...h, schemaVersion: 9 })).toThrow();
  expect(() => decode([h, h])).toThrow();
});
test("transaction and snapshots", async () => {
  const h = create("A");
  for (let i = 0; i < 13; i++) {
    await save([h]);
    h.rev++;
  }
  expect(await snapshots(h.id)).toHaveLength(10);
  await expect(save([create("B"), { ...h, rev: 1 }])).rejects.toThrow();
  expect(await list()).toHaveLength(1);
});

test("v3 saves preserve item counts and start with a separate empty wallet", () => {
  const h = create("Свен"),
    axe = entry("Инвентарь", "Топор");
  const [old] = decode({
    ...h,
    schemaVersion: 3,
    wallet: undefined,
    rows: [{ ...axe, consumable: undefined }],
  });
  expect(old.wallet).toEqual({ copper: 0, silver: 0, gold: 0 });
  expect(old.rows[0]).toEqual(axe);
  expect(() => useRow(old, old.rows[0])).toThrow();
  expect(old.rows[0].qty).toBe(1);
  old.rows[0].consumable = true;
  useRow(old, old.rows[0]);
  expect(old.rows[0].qty).toBe(0);
  expect(() => useRow(old, old.rows[0])).toThrow();
});
test("independent coin counts survive export without conversion", () => {
  const h = create("Свен");
  h.wallet = { copper: 135, silver: 247, gold: 1 };
  expect(decode(JSON.parse(JSON.stringify(h)))[0].wallet).toEqual(h.wallet);
  const previous = { currency: "Монеты", balance: 1234 };
  const [old] = decode({ ...h, schemaVersion: 4, wallet: previous });
  expect(old.wallet).toEqual({ copper: 0, silver: 0, gold: 0, previous });
});
