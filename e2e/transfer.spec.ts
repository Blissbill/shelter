import { test, expect } from "@playwright/test";
test("backup, order, long notes and switching", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.goto("./");
  await p.getByPlaceholder("Имя нового персонажа").fill("Лис");
  await b("Создать персонажа").click();
  await b("Инвентарь").click();
  for (const name of ["Зелье", "Монета"]) {
    await b("Добавить").click();
    await p.getByPlaceholder("Название", { exact: true }).first().fill(name);
    await p
      .getByPlaceholder("Описание")
      .first()
      .fill("Древний свиток ".repeat(120));
    await b("Сохранить").click();
    await expect(p.locator("b").filter({ hasText: name })).toBeVisible();
  }
  await p.locator("summary").filter({ hasText: "Подробнее" }).last().click();
  await p
    .locator("section")
    .last()
    .locator("button:has(.lucide-chevron-up)")
    .click();
  await expect(p.locator("b").first()).toContainText("Монета");
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  const wait = p.waitForEvent("download");
  await b("Экспорт").click();
  const file = await (await wait).path();
  await b("Персонажи").click();
  await p.locator("input[type=file]").setInputFiles(file);
  await b("Импортировать").click();
  await expect(p.getByRole("heading", { name: "Лис" })).toBeVisible();
  await b("Персонажи").click();
  await expect(p.getByRole("heading", { name: "Лис" })).toHaveCount(2);
  await p.getByRole("button", { name: "Лис", exact: true }).last().click();
  await b("Инвентарь").click();
  await expect(p.locator("b")).toHaveCount(2);
});
