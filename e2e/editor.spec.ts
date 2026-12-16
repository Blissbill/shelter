import { test, expect } from "@playwright/test";
test("profile, image crop and fixed scrolling editors", async ({
  page: p,
}, info) => {
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const screenshot = async (tag: string) =>
    p.screenshot({
      path: ".codex/tmp/" + info.project.name + "-editor-" + tag + ".png",
    });
  await p.setViewportSize({ width: 1180, height: 820 });
  await p.goto("./");
  await p.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await b("Создать персонажа").click();
  await b("Персонаж").click();
  const bio = p.getByRole("textbox", { name: "Биография", exact: true });
  const story =
    "Свен родился у подножия гор. За старым перевалом начиналось море. ".repeat(
      130,
    );
  async function checkText(field: typeof bio) {
    const height = await field.evaluate((el) => el.clientHeight);
    await field.fill(story);
    await expect(field).toHaveCSS("resize", "none");
    expect(await field.evaluate((el) => el.clientHeight)).toBe(height);
    expect(
      await field.evaluate((el) => el.scrollHeight > el.clientHeight),
    ).toBeTruthy();
    await field.blur();
  }
  await checkText(bio);
  await p.evaluate(() => scrollTo(0, 0));
  await screenshot("profile");
  await p
    .locator(".pictureControl input[type=file]")
    .setInputFiles("public/icon192.png");
  await b("Применить обрезку").click();
  await expect(p.locator(".profilePhoto img")).toBeVisible();
  await p.reload();
  await b("Персонаж").click();
  await expect(bio).toHaveValue(story);
  await expect(p.locator(".profilePhoto img")).toBeVisible();
  for (const [width, height] of [
    [820, 1180],
    [375, 812],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  for (const [tab, width, height] of [
    ["Заметки", 820, 1180],
    ["Инвентарь", 375, 812],
    ["Способности", 1024, 768],
    ["Эффекты", 812, 375],
  ] as const) {
    await p.setViewportSize({ width, height });
    await b(tab).click();
    await b("Добавить").click();
    const dialog = p.getByRole("dialog"),
      body = dialog.locator(".entryBody");
    await dialog
      .getByPlaceholder("Название", { exact: true })
      .first()
      .fill("Запись");
    const save = b("Сохранить");
    const y = (await save.boundingBox())!.y;
    await checkText(dialog.locator(".entryDescription"));
    await body.evaluate((el) => (el.scrollTop = 0));
    await screenshot(tab + width);
    await body.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(save).toBeInViewport({ ratio: 0.98 });
    await expect(b("Закрыть")).toBeInViewport({ ratio: 0.98 });
    expect((await save.boundingBox())!.y).toBe(y);
    expect(
      await body.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    if (tab === "Инвентарь") {
      await dialog
        .locator("input[type=file]")
        .setInputFiles("public/icon192.png");
      await b("Применить обрезку").click();
      await expect(dialog.locator(".pictureButton img")).toBeVisible();
    }
    await save.click();
    await expect(dialog).toHaveCount(0);
  }
});
