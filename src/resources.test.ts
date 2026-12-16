import { test, expect } from "vitest";
import { create } from "./model";
import { adjustResource, allocation } from "./resources";
test("increments stop at the current maximum even with manual overrides enabled", () => {
  const h = create("A");
  h.current.HP = 11.5;
  adjustResource(h, "HP", 1);
  expect(h.current.HP).toBe(12);
  h.current.HP = 15;
  adjustResource(h, "HP", 1);
  expect(h.current.HP).toBe(15);
  adjustResource(h, "MP", 1);
  expect(h.current.MP).toBe(0);
});
test("temporary health absorbs manual damage before HP without consuming armor", () => {
  const h = create("A");
  h.temp.HP = 3;
  h.current.ARMOR = 7;
  adjustResource(h, "HP", -5);
  expect([h.temp.HP, h.current.HP, h.current.ARMOR]).toEqual([0, 10, 7]);
  adjustResource(h, "HP", 7);
  expect([h.current.HP, h.temp.HP]).toEqual([12, 0]);
});
test("unspent points use base values, including hidden skills", () => {
  const h = create("A");
  h.base.RUN = 6;
  h.base.STR = 7;
  h.mods.push({
    id: "m",
    target: "STR",
    on: true,
    value: "3",
    name: "",
    desc: "",
    source: "manual",
  });
  expect(allocation(h)[0].remaining).toBe(1);
  h.custom.SWIM = {
    type: "Навык",
    parent: "STR",
    name: "Плавание",
    color: "",
    icon: "",
    hidden: true,
    desc: "",
  };
  h.base.SWIM = 1;
  expect(allocation(h)[0].remaining).toBe(0);
});
