import { test, expect } from "@playwright/test";
test("free allocation and anatomical equipment", async ({ page: p }, info) => {
  await p.setViewportSize({ width: 1180, height: 820 });
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await b("Создать персонажа").click();
  const input = p.getByLabel("Бег", { exact: true });
  await input.fill("15");
  await input.blur();
  await expect(p.getByTitle("Расчёт · Бег")).toHaveText("21");
  await p.locator(".attributes").screenshot({
    path: ".codex/tmp/" + info.project.name + "-attributes.png",
  });
  await b("Снаряжение").click();
  await b("Слот · Тело").click();
  await b("Добавить предмет").click();
  await p
    .getByPlaceholder("Название", { exact: true })
    .first()
    .fill("Кожаная кираса");
  await b("Сохранить").click();
  await p.locator(".inspectItem").first().click();
  await b("Надеть").click();
  await expect(b("Слот · Тело")).toContainText("Кожаная кираса");
  await b("Настроить слоты").click();
  await b("Добавить кольцо").click();
  await b("Закрыть").click();
  await expect(b("Слот · Кольцо 2")).toBeVisible();
  for (const [width, height] of [
    [1180, 820],
    [1024, 768],
    [820, 1180],
    [375, 812],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => scrollTo(0, 0));
    await p.screenshot({
      path: ".codex/tmp/" + info.project.name + "-gear" + width + ".png",
      fullPage: true,
    });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await b("Снять").click();
  await expect(b("Слот · Тело")).toContainText("Свободно");
  await p.setViewportSize({ width: 1180, height: 820 });
  await p.evaluate(() => scrollTo(0, 0));
  const a = await b("Перетащить · Кожаная кираса").boundingBox(),
    z = await b("Слот · Плечи").boundingBox();
  if (!a || !z) throw Error("Missing target");
  await p.mouse.move(a.x + 20, a.y + 20);
  await p.mouse.down();
  await p.waitForTimeout(100);
  await p.mouse.move(z.x + 20, z.y + 20, { steps: 20 });
  await p.waitForTimeout(150);
  await p.mouse.up();
  await expect(b("Слот · Плечи")).toContainText("Кожаная кираса");
  await p.reload();
  await b("Снаряжение").click();
  await expect(b("Слот · Плечи")).toContainText("Кожаная кираса");
  await expect(b("Слот · Кольцо 2")).toBeVisible();
});
