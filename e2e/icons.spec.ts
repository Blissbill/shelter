import { test, expect } from "@playwright/test";
test("offline icon picker and in-app removal", async ({
  page: p,
  context,
}, info) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await p.goto("./");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Лис");
  await b("Создать персонажа").click();
  await b("Инвентарь").click();
  await b("Добавить").click();
  await context.setOffline(true);
  await p
    .getByPlaceholder("Название", { exact: true })
    .first()
    .fill("Щит дозора");
  await b("Выбрать иконку").click();
  await expect(p.locator(".iconGrid button")).toHaveCount(60);
  await p.screenshot({
    path: ".codex/tmp/" + info.project.name + "-picker.png",
  });
  await p.getByPlaceholder("Поиск иконок").fill("щит");
  await b("Щит").click();
  await p.getByPlaceholder("Слот снаряжения").fill("Левая рука");
  await b("Сохранить").click();
  await expect(p.locator("b .itemSymbol")).toHaveCount(1);
  await b("Надеть").click();
  await expect(b("Снять")).toBeVisible();
  await b("Снаряжение").click();
  await expect(b("Слот · Левая рука").locator(".itemSymbol")).toHaveCount(1);
  await p.reload();
  await b("Инвентарь").click();
  await expect(p.locator("b .itemSymbol")).toHaveCount(1);
  await p.locator("summary").filter({ hasText: "Левая рука" }).click();
  await b("Удалить · Щит дозора").click();
  await expect(p.getByRole("dialog")).toContainText("Предмет надет");
  await p.screenshot({
    path: ".codex/tmp/" + info.project.name + "-delete.png",
  });
  await b("Отмена").click();
  await expect(b("Снять")).toBeVisible();
  await b("Удалить · Щит дозора").click();
  await b("Удалить").click();
  await expect(p.getByText("Нет записей")).toBeVisible();
  await b("Отменить действие").click();
  await expect(p.locator("b .itemSymbol")).toHaveCount(1);
  await expect(b("Снять")).toBeVisible();
});
