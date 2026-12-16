import { test, expect } from "@playwright/test";
import { create, entry } from "../src/model";
test("upgrade local v3 hero and its undo snapshot", async ({ page: p }) => {
  const hero = create("Свен");
  const old = {
    ...hero,
    schemaVersion: 3,
    wallet: undefined,
    rows: [
      { ...entry("Инвентарь", "Топор"), fav: true, consumable: undefined },
    ],
  };
  await p.route("**/legacy.html", (route) =>
    route.fulfill({ contentType: "text/html", body: "<html></html>" }),
  );
  await p.goto("./legacy.html");
  await p.evaluate(
    (data) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("SHELTER", 30);
        req.onupgradeneeded = () => {
          const db = req.result;
          const heroes = db.createObjectStore("heroes", { keyPath: "id" });
          heroes.createIndex("updated", "updated");
          const history = db.createObjectStore("history", {
            keyPath: "seq",
            autoIncrement: true,
          });
          history.createIndex("hero", "hero");
          db.createObjectStore("prefs", { keyPath: "id" });
          heroes.add(data);
          history.add({ hero: data.id, data: { ...data, name: "Раньше" } });
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          req.result.close();
          localStorage.setItem("active", data.id);
          resolve();
        };
      }),
    old,
  );
  await p.goto("./");
  await expect(
    p.getByRole("heading", { name: "Свен", exact: true }),
  ).toBeVisible();
  await p.getByRole("button", { name: "Топор × 1" }).click();
  await expect(p.getByLabel("Золотые монеты")).toHaveValue("0");
  await expect(p.getByRole("button", { name: /Применить/ })).toHaveCount(0);
  await p.getByRole("button", { name: "Отменить действие" }).click();
  await expect(
    p.getByRole("heading", { name: "Раньше", exact: true }),
  ).toBeVisible();
  await expect(p.getByLabel("Серебряные монеты")).toHaveValue("0");
});
