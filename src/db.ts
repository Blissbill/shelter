import Dexie, { type Table } from "dexie";
import { create as store } from "zustand";
import { type Hero, validate, schema, migrate } from "./model";
export const db = new Dexie("SHELTER");
db.version(1).stores({
  heroes: "id, updated",
  history: "++seq, hero",
  prefs: "id",
});
db.version(5)
  .stores({ heroes: "id, updated", history: "++seq, hero", prefs: "id" })
  .upgrade(async (tx) => {
    await tx
      .table("heroes")
      .toCollection()
      .modify((h) => {
        Object.assign(h, migrate(h));
      });
    await tx
      .table("history")
      .toCollection()
      .modify((s) => {
        s.data = migrate(s.data);
      });
  });
const heroes = db.table<Hero, string>("heroes"),
  history: Table<{ seq?: number; hero: string; data: Hero }, number> =
    db.table("history");
// Safari может вернуть UnknownError при открытии курсора на пустом индексе.
export const list = async () =>
  (await heroes.toArray()).sort(
    (a, b) => b.updated - a.updated || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
  );
export const deletedHeroes = (live: Hero[]) =>
  db.transaction("r", history, async () => {
    if (!(await history.count())) return [];
    const active = new Set(live.map((h) => h.id));
    const ids = await history.orderBy("hero").uniqueKeys();
    return Promise.all(
      ids
        .map(String)
        .filter((id) => !active.has(id))
        .map(async (id) => (await snapshots(id))[0].data),
    );
  });
export const snapshots = (id: string) =>
  history
    .where("hero")
    .equals(id)
    .toArray()
    .then((rows) => rows.reverse());
export async function save(all: Hero[], remove = false) {
  return db.transaction("rw", heroes, history, async () => {
    for (const h of all) {
      const old = await heroes.get(h.id);
      if ((old?.rev ?? 0) !== h.rev)
        throw Error("Другая вкладка изменила лист. Обновите страницу.");
      if (old) {
        await history.add({ hero: h.id, data: old });
        const rows = await snapshots(h.id);
        await history.bulkDelete(rows.slice(10).map((r) => r.seq!));
      }
      if (remove) {
        await heroes.delete(h.id);
        continue;
      }
      await heroes.put(
        validate(schema.parse({ ...h, rev: h.rev + 1, updated: Date.now() })),
      );
    }
  });
}
export const useGame = store<{ hero?: Hero; status: string; error: string }>(
  () => ({ status: "Открытие…", error: "" }),
);
export const set = useGame.setState;
export function report(e: unknown) {
  set({ error: e instanceof Error ? e.message : String(e) });
}
export function open(h?: Hero) {
  set({ hero: h, status: "Сохранено", error: "" });
  localStorage.setItem("active", h?.id ?? "");
}
let queue = Promise.resolve();
export function edit(message: string, fn: (h: Hero) => void) {
  const id = useGame.getState().hero?.id;
  set({ status: "Запись…" });
  queue = queue
    .then(async () => {
      const current = useGame.getState().hero;
      if (!current || current.id !== id) return;
      const h = structuredClone(current);
      fn(h);
      const delta = Object.keys(h.current)
        .filter(
          (k) =>
            current.current[k] !== undefined &&
            h.current[k] !== current.current[k],
        )
        .map((k) => k + " " + current.current[k] + " → " + h.current[k])
        .join(" · ");
      if (message)
        h.log = [
          new Date().toLocaleTimeString() +
            " · " +
            message +
            (delta ? " · " + delta : ""),
          ...h.log,
        ].slice(0, 200);
      await save([h]);
      h.rev++;
      h.updated = Date.now();
      if (useGame.getState().hero?.id === id)
        set({ hero: h, status: "Сохранено" });
    })
    .catch((e) => {
      set({ status: "Изменения отклонены" });
      report(e);
    });
  return queue;
}
export const flush = () => queue;
export async function undo() {
  await flush();
  const h = useGame.getState().hero;
  if (!h) return;
  const [last] = await snapshots(h.id);
  if (!last) throw Error("Нет предыдущего состояния");
  await db.transaction("rw", heroes, history, async () => {
    if ((await heroes.get(h.id))?.rev !== h.rev)
      throw Error("Обновите страницу");
    const prev = { ...last.data, rev: h.rev + 1, updated: Date.now() };
    await heroes.put(prev);
    await history.delete(last.seq!);
  });
  open(await heroes.get(h.id));
}
