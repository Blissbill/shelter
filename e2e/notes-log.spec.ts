import { test, expect } from "@playwright/test";
test("collapsible combat log and compact note hashtags", async ({
  page: p,
}, info) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Лис");
  await b("Создать персонажа").click();
  await b("Сражение").click();
  await b("Начать бой").click();
  const log = p.locator(".combatLog"),
    toggle = log.locator("summary");
  await expect(log.locator("p").first()).toBeHidden();
  await toggle.click();
  await expect(log.locator("p").first()).toContainText("Раунд 1");
  await b("Следующий раунд").click();
  await expect(log.locator("p").first()).toContainText("Раунд 2");
  await p.reload();
  await b("Сражение").click();
  await expect(log.locator("p").first()).toContainText("Раунд 2");
  await toggle.click();
  await expect(log.locator("p").first()).toBeHidden();
  await b("Заметки").click();
  await b("Добавить").click();
  await p.getByPlaceholder("Название", { exact: true }).fill("Встреча");
  const raw = "tag1, #tag2#Лес;   следы";
  await p.getByLabel("Теги", { exact: true }).fill(raw);
  await b("Сохранить").click();
  await expect(p.locator(".noteTags")).toHaveText("#tag1#tag2#Лес#следы");
  await p.getByPlaceholder("Поиск", { exact: true }).fill("#следы");
  await p.getByText("Подробнее", { exact: true }).click();
  await expect(p.getByText(/Теги ·/)).toHaveCount(0);
  await p.screenshot({ path: ".codex/tmp/" + info.project.name + "-tags.png" });
  await b("Изменить").click();
  await expect(p.getByLabel("Теги", { exact: true })).toHaveValue(raw);
});
