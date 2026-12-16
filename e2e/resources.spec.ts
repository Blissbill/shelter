import { test, expect } from "@playwright/test";
test("resource controls, help, temporary health and spare points", async ({
  page: p,
}, info) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const field = (name: string) => p.getByLabel(name, { exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Лис");
  await b("Создать персонажа").click();
  await expect(b("Увеличить Здоровье")).toBeDisabled();
  await expect(b("Увеличить Мана")).toBeDisabled();
  await b("Справка · Здоровье").click();
  await expect(p.getByRole("dialog").locator("input,select")).toHaveCount(0);
  await b("Закрыть").click();
  await field("Временное здоровье").fill("2");
  await field("Временное здоровье").blur();
  await expect(
    p.locator('.resources input[aria-label="Временное здоровье"]'),
  ).toHaveValue("2");
  const bar = p.locator(".resources .bar").first();
  const gold = bar.locator(".temporarySegment");
  await expect(gold).toBeVisible();
  const fraction = () =>
    bar.evaluate((el) =>
      Array.from(el.children, (x) =>
        Math.round(
          (x.getBoundingClientRect().width / el.getBoundingClientRect().width) *
            100,
        ),
      ),
    );
  await expect.poll(fraction).toEqual([86, 14]);
  await b("Уменьшить Здоровье").click();
  await expect(field("Временное здоровье")).toHaveValue("1");
  await expect(field("Здоровье")).toHaveValue("12");
  await p.screenshot({ path: ".codex/tmp/" + info.project.name + "-hp.png" });
  await b("Уменьшить Здоровье").click();
  await expect(field("Здоровье")).toHaveValue("12");
  await expect(field("Временное здоровье")).toHaveValue("0");
  await expect(gold).toHaveCount(0);
  await expect.poll(fraction).toEqual([100]);
  await b("Отменить действие").click();
  await expect(field("Здоровье")).toHaveValue("12");
  await expect(field("Временное здоровье")).toHaveValue("1");
  await expect(gold).toBeVisible();
  await field("Здоровье").fill("6");
  await field("Здоровье").blur();
  await expect.poll(fraction).toEqual([46, 8]);
  await b("Сражение").click();
  await expect(gold).toBeVisible();
  await b("Основной лист").click();
  await field("Бег").fill("6");
  await field("Бег").blur();
  await expect(p.locator(".freePoints")).not.toContainText("Сила");
  await field("Сила").fill("7");
  await field("Сила").blur();
  await expect(p.locator(".freePoints")).toContainText("Сила +1");
  await field("Бег").fill("7");
  await field("Бег").blur();
  await expect(p.locator(".freePoints")).not.toContainText("Сила");
  await expect(p.getByText(/Вложено/)).toHaveCount(0);
  await b("Настроить · Сила").click();
  await expect(p.locator("#formula")).not.toHaveAttribute("list");
  await p.getByText("Переменные", { exact: true }).click();
  await expect(
    p.getByRole("dialog").getByText("min(", { exact: true }),
  ).toHaveCount(0);
});

test("resource settings directly edit only the maximum", async ({
  page: p,
}, info) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await p.goto("./");
  const b = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  await p.getByPlaceholder("Имя нового персонажа").fill("Лис");
  await b("Создать персонажа").click();
  await b("Уменьшить Здоровье").click();
  await expect(p.getByLabel("Здоровье", { exact: true })).toHaveValue("11");
  for (const name of [
    "Мана",
    "Рассудок",
    "Решимость",
    "Активная броня",
    "Здоровье",
  ]) {
    await b("Настроить · " + name).click();
    const dialog = p.getByRole("dialog");
    await expect(dialog.getByLabel("Максимум", { exact: true })).toBeVisible();
    await expect(
      dialog.getByText(
        /До максимума|Вычесть|Прибавить|Временное значение|Ежедневный отдых|Здоровье −1|Психический урон|Минимум/,
      ),
    ).toHaveCount(0);
    if (name !== "Здоровье") await b("Закрыть").click();
  }
  await p.locator("#formula").fill("18");
  await p
    .getByRole("dialog")
    .screenshot({ path: ".codex/tmp/" + info.project.name + "-max.png" });
  await b("Сохранить").click();
  const hp = p.locator(".resources section").first();
  await expect(hp).toContainText("/ 18");
  await p.reload();
  await expect(hp).toContainText("/ 18");
  await expect(p.getByLabel("Здоровье", { exact: true })).toHaveValue("11");
  await b("Сражение").click();
  await b("Настроить · Здоровье").click();
  await expect(p.locator("#formula")).toHaveValue("18");
});
