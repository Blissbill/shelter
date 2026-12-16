import { test, expect } from "@playwright/test";
test("wallet, favorites and consumable items", async ({ page: p }, info) => {
  await p.setViewportSize({ width: 375, height: 812 });
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.goto("./");
  await p.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await b("Создать персонажа").click();
  await expect(p.locator("nav button").first()).toHaveAccessibleName(
    "Основной лист",
  );
  await b("Инвентарь").click();
  const coin = (name: string) =>
    p.getByRole("spinbutton", { name: name + " монеты" });
  for (const [name, value] of [
    ["Медные", "127"],
    ["Серебряные", "34"],
    ["Золотые", "5"],
  ]) {
    await coin(name).fill(value);
    await coin(name).press("Tab");
  }
  await expect(coin("Медные")).toHaveValue("127");
  await expect(coin("Серебряные")).toHaveValue("34");
  await expect(coin("Золотые")).toHaveValue("5");
  await p.screenshot({
    path: ".codex/tmp/" + info.project.name + "-coins.png",
  });
  for (const name of ["Топор", "Зелье"]) {
    await b("Добавить").click();
    const dlg = p.getByRole("dialog");
    await dlg.getByPlaceholder("Название", { exact: true }).fill(name);
    await dlg.getByLabel("Описание").fill("Описание " + name);
    if (name === "Зелье") await dlg.getByText(/Расходник/).click();
    await b("Сохранить").click();
    await p
      .locator(".objectRow")
      .filter({ hasText: name })
      .getByLabel("Закрепить")
      .click();
  }
  await b("Основной лист").click();
  await expect(b("Применить")).toHaveCount(0);
  await expect(b("Применить −1")).toHaveCount(1);
  await b("Применить −1").click();
  await expect(b("Зелье × 0")).toBeVisible();
  await b("Топор × 1").click();
  await expect(p.getByText("Описание Топор", { exact: true })).toBeInViewport();
  await expect(
    p.locator(".objectRow").filter({ hasText: "Топор" }),
  ).toBeFocused();
  await p.screenshot({
    path: ".codex/tmp/" + info.project.name + "-wallet.png",
  });
  await p.reload();
  await b("Инвентарь").click();
  await expect(coin("Медные")).toHaveValue("127");
  await expect(coin("Серебряные")).toHaveValue("34");
  await expect(coin("Золотые")).toHaveValue("5");
  await expect(p.getByText(/Топор × 1/)).toBeVisible();
  await expect(b("Закончилось")).toBeDisabled();
});
