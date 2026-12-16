import { askName, approve } from "./requests";
import { useEffect, useState } from "react";
import { create, decode, id, type Hero, engine } from "./model";
import { db, edit, flush, list, open, report, save, snapshots } from "./db";
import { Check, Modal, N, Select } from "./ui";
import { Button } from "./components/ui/button";
import { groups } from "./system";
export function download(data: Hero | Hero[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download =
    "SHELTER-" + (Array.isArray(data) ? "backup" : data.name) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  localStorage.setItem("export", new Date().toLocaleString());
}
export async function activate(h: Hero) {
  await flush();
  await save([h]);
  open({ ...h, rev: h.rev + 1 });
}
export function Library({ go }: { go: () => void }) {
  const [all, set] = useState<Hero[]>([]),
    [name, rename] = useState(""),
    [data, preview] = useState<Hero[]>([]),
    [conflict, choose] = useState("Создать копии");
  const [deleted, trash] = useState<Hero[]>([]);
  const refresh = () =>
    flush()
      .then(list)
      .then(async (live) => {
        set(live);
        const ids = await db.table("history").orderBy("hero").uniqueKeys();
        const missing = ids
          .map(String)
          .filter((a) => !live.some((b) => b.id === a));
        trash(
          await Promise.all(
            missing.map(async (a) => (await snapshots(a))[0].data),
          ),
        );
      })
      .catch(report);
  useEffect(() => {
    void refresh();
  }, []);
  async function commit() {
    await flush();
    const next = data.map((h) => {
      const old = all.find((a) => a.id === h.id);
      return {
        ...h,
        id: old && conflict === "Создать копии" ? id() : h.id,
        rev: conflict === "Заменить" && old ? old.rev : 0,
      };
    });
    await save(next);
    preview([]);
    open({ ...next[0], rev: next[0].rev + 1 });
    go();
  }
  return (
    <div className="library">
      <h2>Персонажи</h2>
      <form
        className="wrap"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) activate(create(name.trim())).then(go).catch(report);
        }}
      >
        <input
          className="grow"
          placeholder="Имя нового персонажа"
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <Button disabled={!name.trim()}>Создать персонажа</Button>
      </form>
      {all.map((h) => (
        <section key={h.id}>
          <div className="wrap">
            {h.portrait && <img src={h.portrait} />}
            <button
              className="grow left"
              onClick={() => {
                open(h);
                go();
              }}
            >
              <h3>{h.name}</h3>
            </button>
            {h.profile.Раса} {h.profile.Класс} · Здоровье {h.current.HP} · Мана{" "}
            {h.current.MP} · {new Date(h.updated).toLocaleString()}
          </div>
          <div className="wrap">
            <button onClick={() => download(h)}>Экспорт</button>
            <button
              onClick={() =>
                activate({ ...h, id: id(), rev: 0, name: h.name + " · копия" })
                  .then(go)
                  .catch(report)
              }
            >
              Создать копию
            </button>
            <button
              onClick={async () => {
                const s = await askName(
                  "Переименовать персонажа",
                  "Имя",
                  h.name,
                );
                if (s?.trim())
                  activate({ ...h, name: s })
                    .then(go)
                    .catch(report);
              }}
            >
              Переименовать
            </button>
            <button
              onClick={async () => {
                if (
                  await approve(
                    "Удалить персонажа?",
                    "«" +
                      h.name +
                      "» можно будет восстановить в разделе персонажей.",
                    "Удалить",
                    true,
                  )
                )
                  save([h], true)
                    .then(() => {
                      open();
                      return refresh();
                    })
                    .catch(report);
              }}
            >
              Удалить
            </button>
          </div>
        </section>
      ))}
      <section>
        <h3>Перенос и резервирование</h3>
        {deleted.map((d) => (
          <div key={d.id} className="wrap">
            <span>{d.name} · удалён</span>
            <button
              onClick={() =>
                activate({ ...d, rev: 0 })
                  .then(go)
                  .catch(report)
              }
            >
              Восстановить
            </button>
          </div>
        ))}
        <label>
          Импорт JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                try {
                  preview(decode(JSON.parse(await f.text())));
                } catch (err) {
                  report(err);
                }
            }}
          />
        </label>
        <button disabled={!all.length} onClick={() => download(all)}>
          Экспорт всех
        </button>
      </section>
      {data.length > 0 && (
        <Modal title="Проверка импорта" close={() => preview([])}>
          {data.map((h) => (
            <p key={h.id}>
              {h.name} · {h.profile.Класс} · {h.rows.length} записей{" "}
              {all.some((a) => a.id === h.id) && "· Уже существует"}
            </p>
          ))}
          <Select
            items={["Создать копии", "Заменить"]}
            v={conflict}
            set={choose}
          />
          <button className="primary" onClick={() => commit().catch(report)}>
            Импортировать
          </button>
        </Modal>
      )}
    </div>
  );
}
export function Settings({ h }: { h: Hero }) {
  const [storage, info] = useState(""),
    [backups, set] = useState<Awaited<ReturnType<typeof snapshots>>>([]),
    [key, code] = useState(""),
    [name, rename] = useState(""),
    [type, kind] = useState("Показатель"),
    [parent, group] = useState("STR");
  async function inspect() {
    const s = navigator.storage,
      a = await s?.estimate?.();
    info(
      "Постоянное хранение · " +
        ((await s?.persisted?.()) ? "да" : "не подтверждено") +
        " · " +
        (a
          ? ((a.usage ?? 0) / 1048576).toFixed(1) +
            " МБ из " +
            ((a.quota ?? 0) / 1048576).toFixed(0) +
            " МБ"
          : "нет оценки"),
    );
  }
  useEffect(() => {
    inspect().catch(report);
    snapshots(h.id).then(set).catch(report);
  }, [h.rev]);
  const { title } = engine(h);
  return (
    <>
      <h2>Настройки листа</h2>
      <section>
        {(
          [
            ["confirmUse", "Подтверждать применение предметов и способностей"],
            ["two", "Двуручное оружие"],
            ["cap", "Ограничивать текущие ресурсы максимумом при изменении"],
            ["auto", "Автоматический расход и восстановление"],
            ["tick", "Автоматические длительности"],
          ] as const
        ).map(([k, label]) => (
          <Check
            key={k}
            label={label}
            v={h[k]}
            set={(v) =>
              edit(label, (x) => {
                x[k] = v;
              })
            }
          />
        ))}
        <div className="wrap">
          <label>
            Расход за раунд{" "}
            <N
              label="Расход"
              v={h.spend}
              set={(n) =>
                edit("Расход", (x) => {
                  x.spend = n;
                })
              }
            />
          </label>
          <label>
            Отдых{" "}
            <N
              label="Отдых"
              v={h.rest}
              set={(n) =>
                edit("Отдых", (x) => {
                  x.rest = n;
                })
              }
            />
          </label>
          <label>
            Куб проверки
            <input
              defaultValue={h.check}
              onBlur={(e) => {
                const s = e.target.value;
                void edit("Куб", (x) => {
                  x.check = s;
                });
              }}
            />
          </label>
        </div>
      </section>
      <section>
        <h3>Блоки листа</h3>
        {h.blocks.map((b, i) => (
          <div className="line" key={b}>
            <Check
              label={b}
              v={!h.hidden.includes(b)}
              set={(v) =>
                edit("Блоки", (x) => {
                  x.hidden = v
                    ? x.hidden.filter((s) => s !== b)
                    : [...x.hidden, b];
                })
              }
            />
            <button
              disabled={!i}
              onClick={() =>
                edit("Порядок", (x) => {
                  x.blocks.splice(i, 1);
                  x.blocks.splice(i - 1, 0, b);
                })
              }
            >
              Выше
            </button>
          </div>
        ))}
      </section>
      <section>
        <h3>Свои показатели</h3>
        {Object.entries(h.custom).map(([k, v]) => (
          <div key={k} className="wrap">
            <Check
              label={v.name + " [" + k + "]"}
              v={!v.hidden}
              set={(a) =>
                edit("Видимость", (x) => {
                  x.custom[k].hidden = !a;
                })
              }
            />
            <input
              placeholder="Символ"
              aria-label="Символ"
              defaultValue={v.icon}
              onBlur={(e) => {
                const a = e.target.value;
                void edit("Символ", (x) => {
                  x.custom[k].icon = a;
                });
              }}
            />
            <input
              placeholder="Описание"
              defaultValue={v.desc}
              onBlur={(e) => {
                const a = e.target.value;
                void edit("Описание", (x) => {
                  x.custom[k].desc = a;
                });
              }}
            />
            <button
              onClick={() =>
                edit("Порядок", (x) => {
                  const keys = Object.keys(x.custom),
                    i = keys.indexOf(k);
                  if (i > 0) {
                    keys.splice(i, 1);
                    keys.splice(i - 1, 0, k);
                    x.custom = Object.fromEntries(
                      keys.map((a) => [a, x.custom[a]]),
                    );
                    x.current = Object.fromEntries(
                      [
                        ...Object.keys(x.current).filter((a) => !x.custom[a]),
                        ...keys.filter((a) => a in x.current),
                      ].map((a) => [a, x.current[a]]),
                    );
                  }
                })
              }
            >
              Выше
            </button>
            <input
              aria-label="Цвет"
              type="color"
              value={v.color}
              onChange={(e) => {
                const s = e.target.value;
                void edit("Цвет", (x) => {
                  x.custom[k].color = s;
                });
              }}
            />
            <button
              onClick={async () => {
                if (
                  await approve(
                    "Удалить параметр?",
                    "Удалить " +
                      k +
                      "? При наличии зависимостей изменение будет отклонено.",
                    "Удалить",
                    true,
                  )
                )
                  void edit("Удаление " + k, (x) => {
                    delete x.custom[k];
                    delete x.base[k];
                    delete x.current[k];
                    delete x.rules[k];
                    delete x.rules[k + "_MAX"];
                    x.mods = x.mods.filter(
                      (m) => m.target !== k && m.target !== k + "_MAX",
                    );
                  });
              }}
            >
              Удалить
            </button>
          </div>
        ))}
        <input
          placeholder="Название"
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <input
          placeholder="Ключ, например SOULS"
          value={key}
          onChange={(e) => code(e.target.value.toUpperCase())}
        />
        <div className="wrap">
          <Select
            items={[
              "Показатель",
              "Характеристика",
              "Навык",
              "Ресурс",
              "Счётчик",
            ]}
            v={type}
            set={kind}
          />
          {type === "Навык" && (
            <Select items={Object.keys(groups)} v={parent} set={group} />
          )}
          <button
            disabled={
              !name.trim() ||
              !/^[A-Z_]\w*$/.test(key) ||
              key in title ||
              key.endsWith("_MAX")
            }
            onClick={() =>
              edit("Новый показатель", (x) => {
                x.custom[key] = {
                  name,
                  type,
                  desc: "",
                  icon: "",
                  color: "#b49a70",
                  parent: type === "Навык" ? parent : "",
                  hidden: false,
                };
                if (["Ресурс", "Счётчик"].includes(type)) x.current[key] = 0;
                else x.base[key] = 0;
              })
            }
          >
            Добавить
          </button>
        </div>
      </section>
      <section>
        <h3>Локальные данные</h3>
        <p>{storage}</p>
        <p>
          Запись · {new Date(h.updated).toLocaleString()} · Экспорт ·{" "}
          {localStorage.getItem("export") || "не выполнялся"}
        </p>
        <div className="wrap">
          <button
            onClick={() =>
              navigator.storage?.persist?.().then(inspect).catch(report)
            }
          >
            Запросить постоянное хранение
          </button>
          <button onClick={() => list().then(download).catch(report)}>
            Резервная копия
          </button>
        </div>
        <p>Браузер может очистить данные. Сохраняйте JSON отдельно.</p>
        {backups.map((b) => (
          <div key={b.seq} className="line">
            {new Date(b.data.updated).toLocaleString()} · {b.data.log[0]}
            <button
              onClick={async () => {
                if (
                  await approve(
                    "Вернуться к снимку?",
                    "Текущие данные персонажа заменятся данными выбранного снимка.",
                    "Восстановить",
                  )
                )
                  activate({ ...b.data, rev: h.rev }).catch(report);
              }}
            >
              Вернуть
            </button>
          </div>
        ))}
      </section>
    </>
  );
}
export async function restore() {
  const active = localStorage.getItem("active");
  open(active ? await db.table<Hero>("heroes").get(active) : undefined);
}
