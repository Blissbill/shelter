import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await page.getByText("Создать персонажа").click();
  await expect(page.getByRole("heading", { name: "Свен" })).toBeVisible();
});
test("responsive", async ({ page }, info) => {
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [810, 1080],
    [820, 1180],
    [1024, 768],
    [1080, 810],
    [1180, 820],
    [1366, 1024],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: ".codex/tmp/" + info.project.name + width + ".png",
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
test("session", async ({ page: p }) => {
  const b = (name: string) =>
      p.getByRole("button", { name, exact: true }).first(),
    saved = () =>
      expect(p.getByText("Сохранено", { exact: true })).toBeAttached();
  await b("Уменьшить Здоровье").click();
  await expect(p.getByLabel("Здоровье", { exact: true })).toHaveValue("11");
  await b("Отменить действие").click();
  await expect(p.getByLabel("Здоровье", { exact: true })).toHaveValue("12");
  await b("Настроить · Инициатива").click();
  await p.locator("#formula").fill("[DEX]");
  await b("Бонус").click();
  await p.getByPlaceholder("Число или формула").fill("[CHA]");
  await b("Сохранить").click();
  await expect(p.getByTitle("Расчёт · Инициатива")).toHaveText("8");
  for (const tab of ["Инвентарь", "Способности"]) {
    await b(tab).click();
    await b("Добавить").click();
    await p
      .getByPlaceholder("Название", { exact: true })
      .first()
      .fill("Запись");
    await b("Сохранить").click();
    await expect(p.getByText(/Запись/).first()).toBeVisible();
    await saved();
    if (tab === "Инвентарь") {
      await b("Надеть").click();
      await b("Снять").click();
    } else await b("Применить").click();
  }
  await b("Сражение").click();
  await b("Начать бой").click();
  await b("Следующий раунд").click();
  await expect(p.getByText("Раунд 2", { exact: true })).toBeVisible();
  await p.reload();
  await b("Сражение").click();
  await expect(p.getByText("Раунд 2", { exact: true })).toBeVisible();
});
test("offline", async ({ page, context }) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByText("Свен", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Свен", { exact: true })).toBeVisible();
});
