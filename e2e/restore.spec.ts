import { test, expect } from "@playwright/test";
test("restore, distribution and touch sorting", async ({
  page: p,
  browserName,
}) => {
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Нора");
  await b("Создать персонажа").click();
  await expect(p.getByText("Обмен", { exact: true })).toHaveCount(0);
  const intel = p.getByLabel("Интеллект", { exact: true });
  await intel.fill("6");
  await intel.blur();
  await expect(p.getByLabel("Интеллект", { exact: true })).toHaveValue("6");
  const skill = p.getByLabel("Технологии", { exact: true });
  await skill.fill("4");
  await skill.blur();
  await expect(p.getByTitle("Расчёт · Технологии")).toHaveText("10");
  await b("Персонажи").click();
  await b("Удалить").click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Удалить", exact: true })
    .click();
  await b("Восстановить").click();
  await expect(p.getByTitle("Расчёт · Технологии")).toHaveText("10");
  await b("Инвентарь").click();
  for (const name of ["Лён", "Шёлк"]) {
    await b("Добавить").click();
    await p.getByPlaceholder("Название", { exact: true }).first().fill(name);
    await b("Сохранить").click();
    await expect(p.locator("b").filter({ hasText: name })).toBeVisible();
  }
  await p.evaluate(() => document.fonts.ready);
  await p.locator(".handle").last().scrollIntoViewIfNeeded();
  const handles = p.locator(".handle"),
    a = await handles.first().boundingBox(),
    z = await handles.last().boundingBox();
  if (!a || !z) throw Error("Missing handles");
  const x = a.x + 15,
    y = a.y + 15,
    to = z.y + 24;
  if (browserName === "chromium") {
    const client = await p.context().newCDPSession(p);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 12; i++)
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y + ((to - y) * i) / 12 }],
      });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.waitForTimeout(120);
    await p.mouse.move(x, to, { steps: 12 });
    await p.waitForTimeout(180);
    await p.mouse.up();
  }
  await expect(p.locator("b").first()).toContainText("Шёлк");
});
