import { test, expect } from "@playwright/test";
test("resource shortcuts and category dialogs", async ({ page: p }, info) => {
  await p.setViewportSize({ width: 375, height: 812 });
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.goto("./");
  await p.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await b("Создать персонажа").click();
  await b("Инвентарь").click();
  const bar = p.locator(".resourceSummary");
  await expect(bar.locator("svg")).toHaveCount(5);
  await expect(bar).not.toContainText("Здоровье");
  await bar.getByTitle("Здоровье").click();
  await expect(b("Справка · Здоровье")).toBeVisible();
  await b("Инвентарь").click();
  await p.locator("summary").filter({ hasText: "Категории ·" }).click();
  const dlg = p.getByRole("dialog"),
    field = dlg.getByRole("textbox");
  await b("Новая категория").click();
  await expect(field).toBeFocused();
  await field.fill("Реликвии");
  await p.screenshot({
    path: ".codex/tmp/" + info.project.name + "-category.png",
  });
  await field.press("Enter");
  const select = p.locator("select").filter({ hasText: "Реликвии" }).first();
  await expect(select).toBeVisible();
  await b("Новая категория").click();
  await field.fill(" реликвии ");
  await expect(dlg.getByRole("alert")).toBeVisible();
  await field.press("Escape");
  await select.selectOption({ label: "Реликвии" });
  await b("Категория").click();
  await field.fill("Находки");
  await field.press("Enter");
  const changed = p.locator("select").filter({ hasText: "Находки" }).first();
  await changed.selectOption({ label: "Находки" });
  await b("Категория").click();
  await b("Удалить категорию").click();
  await dlg.getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(changed).toHaveCount(0);
});
