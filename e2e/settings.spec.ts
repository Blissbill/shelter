import { test, expect } from "@playwright/test";
test("custom counter, summary and snapshots", async ({ page: p }) => {
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Ива");
  await b("Создать персонажа").click();
  await b("Настройки").click();
  await p.getByPlaceholder("Название", { exact: true }).fill("Души");
  await p.getByPlaceholder("Ключ, например SOULS").fill("SOULS");
  await p
    .locator("select")
    .filter({ hasText: "Счётчик" })
    .selectOption({ label: "Счётчик" });
  await b("Добавить").click();
  await expect(p.getByText("Души [SOULS]")).toBeVisible();
  await b("Основной лист").click();
  await b("Настроить · Души").click();
  await p.locator("#formula").fill("3");
  await b("Сохранить").click();
  await b("Увеличить Души").click();
  await expect(p.getByLabel("Души", { exact: true })).toHaveValue("1");
  await b("Настройки").click();
  await b("Вернуть").click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Восстановить", exact: true })
    .click();
  await b("Основной лист").click();
  await expect(p.getByLabel("Души", { exact: true })).toHaveValue("0");
});
