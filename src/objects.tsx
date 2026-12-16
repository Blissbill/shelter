import { Wallet } from "./wallet";
import { askName } from "./requests";
import { IconPicker, SymbolIcon } from "./icons";
import { slotNames } from "./slots";
import { useState, useEffect, type ReactNode } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Star,
  Plus,
  Pencil,
  ChevronUp,
  ChevronDown,
  Copy,
  Trash2,
} from "lucide-react";
import { entry, id, engine, type Row, type Hero } from "./model";
import { limits } from "./system";
import { edit } from "./db";
import { Modal, Check, Modifiers, N, Picture, Select } from "./ui";
function Sort({ r, children }: { r: Row; children: ReactNode }) {
  const s = useSortable({ id: r.id });
  return (
    <section
      ref={s.setNodeRef}
      id={"row-" + r.id}
      tabIndex={-1}
      className="objectRow"
      style={{
        transform: CSS.Transform.toString(s.transform),
        transition: s.transition,
        position: "relative",
        zIndex: s.isDragging ? 2 : 0,
      }}
    >
      <div className="line">
        <button
          className="handle"
          {...s.attributes}
          aria-label="Переместить"
          {...s.listeners}
        >
          <GripVertical />
        </button>
        {children}
      </div>
    </section>
  );
}
const fields: Record<Row["kind"], string[]> = {
  Инвентарь: ["Редкость", "Свойства", "Заметки"],
  Заметки: ["Теги"],
  Эффекты: ["Источник", "Длительность"],
  Способности: [
    "Механика",
    "Тип действия",
    "Дальность",
    "Область",
    "Цель",
    "Длительность",
    "Урон",
    "Лечение",
    "Тип урона",
    "Восстановление",
    "Теги",
    "Заметки",
  ],
};
export function Editor({
  initial,
  h,
  close,
}: {
  initial: Row;
  h: Hero;
  close: () => void;
}) {
  const [r, set] = useState(initial),
    patch = (p: Partial<Row>) => set({ ...r, ...p });
  const item = r.kind === "Инвентарь",
    ability = r.kind === "Способности",
    note = r.kind === "Заметки",
    effect = r.kind === "Эффекты";
  const save = () =>
    edit("Запись · " + r.name, (x) => {
      const i = x.rows.findIndex((a) => a.id === r.id);
      if (i < 0) x.rows.push(r);
      else x.rows[i] = r;
    });
  useEffect(() => {
    if (note && r !== initial && r.name.trim()) {
      const timer = setTimeout(save, 400);
      return () => clearTimeout(timer);
    }
  }, [r]);
  const nums = (
    a: Partial<
      Record<
        "qty" | "weight" | "price" | "uses" | "max" | "cool" | "wait" | "left",
        string
      >
    >,
  ) => (
    <div className="entryNumbers">
      {Object.entries(a).map(([k, v]) => (
        <label key={k}>
          {v} <N label={v} v={r[k as "qty"]} set={(n) => patch({ [k]: n })} />
        </label>
      ))}
    </div>
  );
  const dice = Array.from((r.details.Урон || "").matchAll(/(\d*)[dк](\d+)/gi)),
    warn =
      new Set(dice.map((m) => m[2])).size === 1 &&
      dice.reduce((a, m) => a + Number(m[1] || 1), 0) > limits[dice[0][2]];
  return (
    <Modal
      editor
      title={r.kind}
      close={() => {
        if (note && r !== initial && r.name.trim()) void save();
        close();
      }}
    >
      <div className={note ? "entryBody noteBody" : "entryBody"}>
        <input
          autoFocus
          placeholder="Название"
          value={r.name}
          onChange={(e) => patch({ name: e.target.value })}
        />
        {!note && (
          <IconPicker value={r.icon} choose={(icon) => patch({ icon })} />
        )}
        <input
          placeholder="Категория"
          list="cats"
          value={r.category}
          onChange={(e) => patch({ category: e.target.value })}
        />
        <datalist id="cats">
          {item &&
            h.categories.map((c) => <option key={"cat" + c}>{c}</option>)}
          {Array.from(
            new Set(
              h.rows
                .map((a) => a.category)
                .concat(
                  note
                    ? ["Дневник", "NPC", "Задания", "Локации", "Лор", "Прочее"]
                    : effect
                      ? [
                          "Положительный",
                          "Отрицательный",
                          "Временная травма",
                          "Постоянная травма",
                        ]
                      : [],
                ),
            ),
          ).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </datalist>
        {note && (
          <div className="wrap">
            {["# ", "• ", "☐ ", "☑ "].map((s) => (
              <button
                key={s}
                onClick={() => patch({ desc: r.desc + "\n" + s })}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <textarea
          aria-label={note ? "Текст заметки" : "Описание"}
          className="entryDescription"
          placeholder="Описание"
          value={r.desc}
          onChange={(e) => patch({ desc: e.target.value })}
        />
        {item && (
          <>
            {nums({ qty: "Количество", weight: "Вес", price: "Цена" })}
            <Check
              label="Расходник · списывать 1 шт. при применении"
              v={r.consumable}
              set={(consumable) => patch({ consumable })}
            />
            <input
              list="slots"
              placeholder="Слот снаряжения"
              value={r.slot}
              onChange={(e) => patch({ slot: e.target.value })}
            />
            <datalist id="slots">
              {slotNames(h).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </datalist>
          </>
        )}
        {ability && (
          <>
            {nums({
              uses: "Осталось",
              max: "Лимит (0 — нет)",
              cool: "Перезарядка",
              wait: "Ждать",
            })}
            <h3>Стоимость</h3>
            <div className="wrap">
              {Object.keys(h.current).map((k) => (
                <label key={k}>
                  {engine(h).title[k]}{" "}
                  <N
                    label={k}
                    v={r.cost[k] ?? 0}
                    set={(n) => patch({ cost: { ...r.cost, [k]: n } })}
                  />
                </label>
              ))}
            </div>
            {warn && (
              <p className="warn">Превышен рекомендованный предел кубов</p>
            )}
          </>
        )}
        {effect && (
          <>
            <Select
              items={[
                "Вручную",
                "Раунды",
                "До конца боя",
                "До отдыха",
                "Постоянно",
              ]}
              v={r.duration}
              set={(duration) => patch({ duration })}
            />
            {nums({ left: "Осталось раундов" })}
          </>
        )}
        {!note && (
          <Check
            label={
              item ? "Экипирован" : ability ? "Пассивная · активна" : "Активен"
            }
            v={r.on}
            set={(on) => patch({ on })}
          />
        )}
        {fields[r.kind].map((k) => {
          const Control = [
            "Заметки",
            "Свойства",
            "Механика",
            "Восстановление",
          ].includes(k)
            ? "textarea"
            : "input";
          return (
            <label key={k}>
              {k}
              <Control
                value={r.details[k] ?? ""}
                onChange={(e) =>
                  patch({ details: { ...r.details, [k]: e.target.value } })
                }
              />
            </label>
          );
        })}
        {(item || ability) &&
          h.rows
            .filter((x) => x.kind === (item ? "Способности" : "Эффекты"))
            .map((x) => (
              <Check
                key={x.id}
                label={"Связать · " + x.name}
                v={r.links.includes(x.id)}
                set={(v) =>
                  patch({
                    links: v
                      ? [...r.links, x.id]
                      : r.links.filter((a) => a !== x.id),
                  })
                }
              />
            ))}
        {!note && (
          <>
            <Picture src={r.image} set={(image) => patch({ image })} />
            <Modifiers
              mods={r.mods}
              h={h}
              update={(mods) => patch({ mods })}
              source={r.id}
            />
          </>
        )}
      </div>
      <footer>
        <button
          className="primary"
          disabled={!r.name.trim()}
          onClick={() => {
            void save();
            close();
          }}
        >
          Сохранить
        </button>
      </footer>
    </Modal>
  );
}
import { Quick } from "./quick";
function noteTags(raw = "") {
  return raw
    .split(/[#\s,;]+/u)
    .filter(Boolean)
    .map((tag) => "#" + tag)
    .join("");
}
export function Objects({
  h,
  kind,
  gear,
  target,
  play,
}: {
  h: Hero;
  kind: Row["kind"];
  gear: boolean;
  target?: string;
  play: boolean;
}) {
  useEffect(() => {
    if (!target) return;
    const node = document.getElementById("row-" + target);
    if (!node) return;
    const details = node.querySelector("details");
    if (details) details.open = true;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "center" });
  }, [target]);
  const [q, search] = useState(""),
    [category, filter] = useState("Все"),
    [draft, show] = useState<Row>(),
    [cards, expand] = useState(false),
    [fav, star] = useState(false);
  const [pending, requestRemoval] = useState<Row>();
  const [fold, hide] = useState<string[]>([]);
  const rows = h.rows.filter((r) => r.kind === kind && (!gear || r.on)),
    visible = rows
      .filter(
        (r) =>
          (!fav || r.fav) &&
          !(kind === "Инвентарь" && fold.includes(r.category)) &&
          (category === "Все" || r.category === category) &&
          [
            r.name,
            r.desc,
            r.category,
            r.slot,
            ...Object.values(r.details),
            kind === "Заметки" ? noteTags(r.details.Теги) : "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
      )
      .sort((a, b) => (kind === "Заметки" ? +b.fav - +a.fav : 0));
  const cats = Array.from(
    new Set([
      ...(kind === "Инвентарь" ? h.categories : []),
      ...rows.map((r) => r.category).filter(Boolean),
    ]),
  );
  function move(a: string, b: string) {
    if (a !== b && b)
      void edit("Порядок", (x) => {
        x.rows = arrayMove(
          x.rows,
          x.rows.findIndex((r) => r.id === a),
          x.rows.findIndex((r) => r.id === b),
        );
      });
  }
  return (
    <>
      <header>
        <h2>
          {gear ? "Снаряжение" : kind} · {rows.length}
        </h2>
        {(!play || kind === "Заметки") && !gear && (
          <button className="primary" onClick={() => show(entry(kind, ""))}>
            <Plus />
            Добавить
          </button>
        )}
      </header>
      {kind === "Инвентарь" && (
        <div className="inventorySummary">
          <Wallet h={h} />
          <small>
            Вес {rows.reduce((s, r) => s + r.weight * r.qty, 0).toFixed(2)} ·
            Стоимость {rows.reduce((s, r) => s + r.price * r.qty, 0).toFixed(2)}
          </small>
        </div>
      )}
      {kind === "Способности" && (rows.length < 8 || rows.length > 10) && (
        <p>Мастер рекомендует 8–10 способностей</p>
      )}
      <div className="wrap">
        <input
          className="grow"
          placeholder="Поиск"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <Select items={["Все", ...cats]} v={category} set={filter} />
        <button
          aria-label="Избранное"
          className={fav ? "active" : ""}
          onClick={() => star(!fav)}
        >
          <Star />
        </button>
        <button onClick={() => expand(!cards)}>
          {cards ? "Список" : "Карточки"}
        </button>
        {category !== "Все" && !play && (
          <button
            onClick={async () => {
              const s = await askName(
                "Изменить категорию",
                "Название категории",
                category,
                ["Все", ...cats.filter((c) => c !== category)],
                true,
              );
              if (s !== null) {
                void edit("Категория", (x) => {
                  if (kind === "Инвентарь")
                    x.categories = cats
                      .map((a) => (a === category ? s : a))
                      .filter(Boolean);
                  x.rows.forEach((r) => {
                    if (r.kind === kind && r.category === category)
                      r.category = s;
                  });
                });
                filter("Все");
              }
            }}
          >
            Категория
          </button>
        )}
      </div>
      {kind === "Инвентарь" && !gear && (
        <details>
          <summary>Категории · {cats.length}</summary>
          {!play && (
            <button
              onClick={async () => {
                const s = await askName(
                  "Новая категория",
                  "Название категории",
                  "",
                  ["Все", ...cats],
                );
                if (s && !cats.includes(s))
                  void edit("Категория", (x) => {
                    x.categories = [...cats, s];
                  });
              }}
            >
              Новая категория
            </button>
          )}
          {cats.map((c, i) => (
            <div className="wrap" key={c}>
              <Check
                label={c}
                v={!fold.includes(c)}
                set={(a) =>
                  hide(a ? fold.filter((s) => s !== c) : [...fold, c])
                }
              />
              {!play && (
                <button
                  disabled={!i}
                  onClick={() =>
                    edit("Категории", (x) => {
                      x.categories = arrayMove(cats, i, i - 1);
                      const list = x.rows
                        .filter((r) => r.kind === kind)
                        .sort(
                          (a, b) =>
                            x.categories.indexOf(a.category) -
                            x.categories.indexOf(b.category),
                        );
                      x.rows = [
                        ...x.rows.filter((r) => r.kind !== kind),
                        ...list,
                      ];
                    })
                  }
                >
                  Выше
                </button>
              )}
            </div>
          ))}
        </details>
      )}
      {!visible.length && (
        <p>{gear ? "Экипируйте предмет в инвентаре." : "Нет записей"}</p>
      )}
      <DndContext
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over) move(String(active.id), String(over.id));
        }}
      >
        <SortableContext items={visible} strategy={verticalListSortingStrategy}>
          {visible.map((r, i) => (
            <Sort key={r.id} r={r}>
              <div className="grow">
                <div className="wrap">
                  {r.image && <img src={r.image} />}
                  <b className="grow">
                    <SymbolIcon value={r.icon} /> {r.name}{" "}
                    {kind === "Инвентарь"
                      ? "× " + r.qty
                      : r.max
                        ? r.uses + "/" + r.max
                        : r.duration === "Раунды"
                          ? r.left + " р."
                          : ""}
                  </b>
                  <button
                    aria-label="Закрепить"
                    className={r.fav ? "active" : ""}
                    onClick={() =>
                      edit("Избранное", (x) => {
                        x.rows.find((a) => a.id === r.id)!.fav = !r.fav;
                      })
                    }
                  >
                    <Star />
                  </button>
                  <Quick h={h} r={r} />
                  {(!play || kind === "Заметки") && (
                    <button aria-label="Изменить" onClick={() => show(r)}>
                      <Pencil />
                    </button>
                  )}
                </div>
                {kind === "Заметки" && noteTags(r.details.Теги) && (
                  <div className="noteTags">{noteTags(r.details.Теги)}</div>
                )}
                <details open={cards}>
                  <summary>
                    {[r.category, r.slot].filter(Boolean).join(" · ") ||
                      "Подробнее"}
                  </summary>
                  {r.desc.split("\n").map((l, j) =>
                    l.startsWith("# ") ? (
                      <h3 key={j}>{l.slice(2)}</h3>
                    ) : /^[☐☑]/.test(l) ? (
                      <Check
                        key={j}
                        label={l.slice(1)}
                        v={l[0] === "☑"}
                        set={(v) =>
                          edit("Список", (x) => {
                            const lines = r.desc.split("\n");
                            lines[j] = (v ? "☑" : "☐") + l.slice(1);
                            x.rows.find((a) => a.id === r.id)!.desc =
                              lines.join("\n");
                          })
                        }
                      />
                    ) : (
                      <div key={j}>{l}</div>
                    ),
                  )}
                  {Object.entries(r.details).map(
                    ([k, v]) =>
                      v &&
                      !(kind === "Заметки" && k === "Теги") && (
                        <p key={k}>
                          {k} · {v}
                        </p>
                      ),
                  )}
                  {(!play || kind === "Заметки") && (
                    <div className="wrap">
                      <button
                        disabled={!i}
                        onClick={() => move(r.id, visible[i - 1].id)}
                      >
                        <ChevronUp aria-label="Выше" />
                      </button>
                      <button
                        disabled={i === visible.length - 1}
                        onClick={() => move(r.id, visible[i + 1].id)}
                      >
                        <ChevronDown aria-label="Ниже" />
                      </button>
                      <button
                        onClick={() =>
                          edit("Копия", (x) => {
                            const a = id();
                            x.rows.push({
                              ...r,
                              name: r.name + " · копия",
                              id: a,
                              on: false,
                              mods: r.mods.map((m) => ({
                                ...m,
                                id: id(),
                                source: a,
                              })),
                            });
                          })
                        }
                      >
                        <Copy />
                      </button>
                      <button
                        aria-label={"Удалить · " + r.name}
                        onClick={() => requestRemoval(r)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  )}
                </details>
              </div>
            </Sort>
          ))}
        </SortableContext>
      </DndContext>
      {pending && (
        <Modal
          title={
            {
              Инвентарь: "Удалить предмет?",
              Заметки: "Удалить заметку?",
              Эффекты: "Удалить эффект?",
              Способности: "Удалить способность?",
            }[pending.kind]
          }
          close={() => requestRemoval(undefined)}
        >
          <div className="removeEntry">
            <strong>
              <SymbolIcon value={pending.icon} />
              {pending.name}
              {pending.kind === "Инвентарь" && pending.qty > 1
                ? " × " + pending.qty
                : ""}
            </strong>
            {pending.kind === "Инвентарь" && pending.on && (
              <p>
                Предмет надет. После удаления он исчезнет из снаряжения, а его
                бонусы перестанут действовать.
              </p>
            )}
            {pending.kind === "Инвентарь" && pending.qty > 1 && (
              <p>Будет удалена вся стопка.</p>
            )}
            <p>Удаление можно отменить стрелкой на верхней панели.</p>
          </div>
          <footer>
            <button onClick={() => requestRemoval(undefined)}>Отмена</button>
            <button
              className="primary"
              onClick={() => {
                void edit("Удаление · " + pending.name, (x) => {
                  x.rows = x.rows.filter((a) => a.id !== pending.id);
                  for (const row of x.rows)
                    row.links = row.links.filter((link) => link !== pending.id);
                });
                requestRemoval(undefined);
              }}
            >
              Удалить
            </button>
          </footer>
        </Modal>
      )}
      {draft && <Editor h={h} initial={draft} close={() => show(undefined)} />}
    </>
  );
}
