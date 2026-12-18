import { test, expect } from "@playwright/test";

test("first launch avoids Safari cursors on empty indexes", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ["openCursor", "openKeyCursor"] as const) {
      const original = IDBIndex.prototype[key];
      Object.defineProperty(IDBIndex.prototype, key, {
        configurable: true,
        value: function (this: IDBIndex, ...args: unknown[]) {
          if (this.objectStore.transaction.db.name === "SHELTER") {
            document.documentElement.dataset.cursorError = this.name;
            throw new DOMException("Unable to open cursor", "UnknownError");
          }
          return Reflect.apply(original, this, args);
        },
      });
    }
  });
  await page.goto("./");
  await page.getByPlaceholder("Имя нового персонажа").fill("Свен");
  await page.getByRole("button", { name: "Создать персонажа" }).click();
  await expect(
    page.getByRole("heading", { name: "Свен", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Персонажи", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Удалить", exact: true }),
  ).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-cursor-error",
    /.+/,
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
});
