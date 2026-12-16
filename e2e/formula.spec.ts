import { test, expect } from "@playwright/test";
test("one field, bonuses, default and readable arithmetic", async ({
  page: p,
}, info) => {
  await p.setViewportSize({ width: 820, height: 1180 });
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await b("Создать персонажа").click();
  const run = p.getByLabel("Бег", { exact: true });
  await run.fill("5");
  await run.blur();
  const score = p.getByTitle("Расчёт · Бег");
  await expect(score).toHaveText("11");
  await p.evaluate(() => document.fonts.ready);
  await p
    .locator(".orb")
    .nth(3)
    .screenshot({ path: ".codex/tmp/" + info.project.name + "-orb.png" });
  await score.click();
  await p.getByText("Бег", { exact: true }).click();
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await b("Настроить · Бег").click();
  await expect(p.getByText("6 + 5 = 11", { exact: true })).toBeVisible();

  const modal = p.getByRole("dialog"),
    f = p.locator("#formula");
  await expect(modal.locator("select, datalist, input[list]")).toHaveCount(0);
  await expect(f).toHaveValue("[STR] + [RUN.BASE]");
  await f.fill("12+[DEX]");
  await f.blur();
  await expect(f).toHaveValue("12 + [DEX]");
  await b("Бонус").click();
  await p.getByPlaceholder("Число или формула").fill("1");
  await expect(modal.getByLabel("Итог", { exact: true })).toHaveText("18");
  await modal.screenshot({
    path: ".codex/tmp/" + info.project.name + "-edit.png",
  });
  await p.setViewportSize({ width: 375, height: 812 });
  await modal.screenshot({
    path: ".codex/tmp/" + info.project.name + "-small.png",
  });
  expect(
    await modal.evaluate((e) => e.scrollWidth <= e.clientWidth),
  ).toBeTruthy();
  await b("Сохранить").click();
  await expect(score).toHaveText("18");
  await b("Настроить · Бег").click();
  await f.fill("1/0");
  await expect(b("Сохранить")).toBeDisabled();
  await f.fill("7");
  await b("Сохранить").click();
  await expect(score).toHaveText("8");
  await b("Настроить · Бег").click();
  await b("Вернуть базовое").click();
  await b("Сохранить").click();
  await expect(score).toHaveText("12");
});
