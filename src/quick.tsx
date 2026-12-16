import { approve } from "./requests";
import { type Hero, type Row, useRow } from "./model";
import { edit } from "./db";
export function Quick({ h, r }: { h: Hero; r: Row }) {
  const item = r.kind === "Инвентарь";
  const toggle = () =>
    edit((r.on ? "Снято · " : "Активно · ") + r.name, (x) => {
      x.rows.find((a) => a.id === r.id)!.on = !r.on;
    });
  return (
    <>
      {r.kind !== "Заметки" && (!item || !r.consumable || r.on || r.slot) && (
        <button
          disabled={item && !r.on && r.qty < 1}
          className={r.on ? "active" : ""}
          onClick={toggle}
        >
          {r.kind === "Инвентарь"
            ? r.on
              ? "Снять"
              : "Надеть"
            : r.on
              ? "Вкл"
              : "Выкл"}
        </button>
      )}
      {(r.kind === "Способности" || (item && r.consumable)) && (
        <button
          disabled={item ? r.qty < 1 : r.wait > 0}
          title={item ? "Списать одну единицу" : undefined}
          onClick={async () =>
            (!h.confirmUse ||
              (await approve(
                "Подтвердите применение",
                item
                  ? "Списать 1 шт. «" + r.name + "»?"
                  : "Применить «" + r.name + "»?",
                "Применить",
              ))) &&
            edit((item ? "Расход −1 · " : "Применение · ") + r.name, (x) =>
              useRow(
                x,
                x.rows.find((a) => a.id === r.id)!,
              ),
            )
          }
        >
          {item
            ? r.qty < 1
              ? "Закончилось"
              : "Применить −1"
            : r.wait
              ? "Ждать " + r.wait
              : "Применить"}
        </button>
      )}
      {r.links
        .map((a) => h.rows.find((b) => b.id === a))
        .map(
          (x) =>
            x?.kind === "Способности" && (
              <button
                key={x.id}
                onClick={() =>
                  edit(x.name, (c) =>
                    useRow(
                      c,
                      c.rows.find((b) => b.id === x.id)!,
                    ),
                  )
                }
              >
                {x.name}
              </button>
            ),
        )}
    </>
  );
}
