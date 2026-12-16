import { askName } from "./requests";
import { SymbolIcon } from "./icons";
import { useEffect, useState } from "react";
import {
  Settings2,
  Dices,
  Minus,
  Plus,
  RotateCcw,
  Heart,
  Brain,
  Flame,
  Shield,
  Droplet,
} from "lucide-react";
import { type Hero, type Row, engine, change, round } from "./model";
import { allocation, resourceHelp, adjustResource } from "./resources";
import { pool } from "./system";
import { edit, undo, report } from "./db";
import { Formula, Modal, N, Picture, Check } from "./ui";
import { Quick } from "./quick";
const resourceStyles: Record<string, [typeof Heart, string]> = {
  HP: [Heart, "#d45e67"],
  MP: [Droplet, "#659ddd"],
  SAN: [Brain, "#ad8acf"],
  RES: [Flame, "#d49450"],
  ARMOR: [Shield, "#76b4aa"],
};
export function resourceStyle(key: string, customColor?: string) {
  const [Icon, color] = resourceStyles[key] ?? [Flame, "#d49450"];
  return { Icon, color: customColor || color };
}
export function Profile({ h }: { h: Hero }) {
  const [fields, set] = useState(h.profile),
    [name, rename] = useState(h.name);
  useEffect(() => {
    set(h.profile);
    rename(h.name);
  }, [h.id]);
  useEffect(() => {
    if (JSON.stringify(fields) === JSON.stringify(h.profile) && name === h.name)
      return;
    const timer = setTimeout(() => void save(), 450);
    return () => clearTimeout(timer);
  }, [fields, name]);
  const save = () =>
    edit("Профиль", (x) => {
      x.profile = fields;
      x.name = name.trim() || x.name;
    });
  const brief = [
    "Фамилия",
    "Прозвище",
    "Возраст",
    "Раса",
    "Класс",
    "Уровень",
    "Рост",
    "Вес",
  ];
  const narrative = [
    ...new Set([
      "Биография",
      "Внешность",
      "Характер",
      "Цели",
      "Страхи",
      "Привязанности",
      "Секреты",
      ...Object.keys(fields).filter((k) => !brief.includes(k)),
    ]),
  ];
  const props = (k: string) => ({
    value: fields[k] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set({ ...fields, [k]: e.target.value }),
    onBlur: save,
  });
  return (
    <div className="profileEditor">
      <h2>Персонаж</h2>
      <div className="profileTop">
        <Picture
          portrait
          src={h.portrait}
          set={(s) =>
            edit("Портрет", (x) => {
              x.portrait = s;
            })
          }
        />
        <div className="profileFacts">
          <label>
            Имя
            <input
              value={name}
              onChange={(e) => rename(e.target.value)}
              onBlur={save}
            />
          </label>
          {brief.map((k) => (
            <label key={k}>
              {k}
              {fields[k]?.includes("\n") ? (
                <textarea {...props(k)} />
              ) : (
                <input {...props(k)} />
              )}
            </label>
          ))}
        </div>
      </div>
      <div className="profileStories">
        {narrative.map((k) => (
          <label key={k} className={k === "Биография" ? "biography" : ""}>
            {k}
            <textarea {...props(k)} />
          </label>
        ))}
      </div>
      <button
        onClick={async () => {
          const k = await askName("Новое поле", "Название поля", "", [
            "Имя",
            ...brief,
            ...narrative,
          ]);
          if (k && !Object.hasOwn(fields, k)) set({ ...fields, [k]: "" });
        }}
      >
        Добавить поле
      </button>
    </div>
  );
}
function ResourceBar({
  label,
  current,
  max,
  temporary,
}: {
  label: string;
  current: number;
  max: number;
  temporary: number;
}) {
  const normal = Math.max(0, current);
  const capacity = Math.max(0, max, normal) + temporary;
  const width = (value: number) =>
    capacity > 0 ? 100 * (value / capacity) + "%" : "0%";
  const description =
    label +
    " " +
    current +
    " из " +
    max +
    (temporary > 0 ? ", временное здоровье +" + temporary : "");
  return (
    <div
      className="bar"
      role="img"
      aria-label={description}
      title={description}
    >
      <div style={{ width: width(normal) }} />
      {temporary > 0 && (
        <div className="temporarySegment" style={{ width: width(temporary) }} />
      )}
    </div>
  );
}
function CombatLog({ entries }: { entries: string[] }) {
  const [expanded, setExpanded] = useState(
    () => localStorage.getItem("shelter.combatLogOpen") === "yes",
  );
  return (
    <details
      className="combatLog"
      open={expanded}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        setExpanded(next);
        localStorage.setItem("shelter.combatLogOpen", next ? "yes" : "no");
      }}
    >
      <summary>
        Журнал <small>{entries.length}</small>
      </summary>
      {entries.length === 0 ? (
        <p>Записей пока нет</p>
      ) : (
        entries.map((line, i) => <p key={i}>{line}</p>)
      )}
    </details>
  );
}
export function Sheet({
  h,
  play,
  battle,
  jump,
  roll,
}: {
  h: Hero;
  play: boolean;
  battle: boolean;
  jump: (r: Row) => void;
  roll: (s: string) => void;
}) {
  const [formula, show] = useState<{ k: string; view: boolean }>(),
    [help, explain] = useState("");
  const { title, get } = engine(h);
  const groups = allocation(h);
  const free = groups.filter((g) => g.remaining > 0);
  const value = (k: string) => (
    <span className="number" title={"Расчёт · " + title[k]}>
      {get(k)}
    </span>
  );
  const gear = (k: string, label = title[k]) =>
    !play && (
      <button
        aria-label={"Настроить · " + label}
        onClick={() => show({ k, view: false })}
      >
        <Settings2 />
      </button>
    );
  const setCurrent = (k: string, n: number) =>
    edit(title[k] + " · " + h.current[k] + " → " + n, (x) => change(x, k, n));
  const rows = h.rows.filter((r) => r.on && r.kind === "Эффекты");
  const baseInput = (k: string) => (
    <N
      label={title[k]}
      v={h.base[k] ?? 0}
      set={(n) =>
        edit(title[k] + " · " + n, (x) => {
          x.base[k] = n;
        })
      }
    />
  );
  const check = (k: string) => <span className="checkName">{title[k]}</span>;
  const skill = (k: string) => (
    <div className="skillLine" key={k}>
      {check(k)}
      {!play && baseInput(k)}
      {value(k)}
      {gear(k)}
    </div>
  );
  const metrics = (
    <div className="metrics">
      {[
        "INIT",
        "BLOCK",
        "DODGE",
        "MOVE",
        "HEAL",
        ...Object.keys(h.custom).filter(
          (k) =>
            !(k in h.current) && !h.custom[k].hidden && !h.custom[k].parent,
        ),
      ].map((k) => (
        <section key={k} style={{ color: h.custom[k]?.color }}>
          <small>
            {h.custom[k]?.icon} {title[k]}
          </small>
          <div className="line">
            {!play && h.custom[k]?.type === "Характеристика" && (
              <N
                v={h.base[k]}
                label={title[k]}
                set={(n) =>
                  edit(title[k], (x) => {
                    x.base[k] = n;
                  })
                }
              />
            )}
            {value(k)}
            {gear(k)}
          </div>
        </section>
      ))}
    </div>
  );
  const blocks: Record<string, React.ReactNode> = {
    Показатели: metrics,
    Характеристики: (
      <>
        {!play && (
          <div role="status" aria-live="polite" className="freePoints">
            {free.length > 0 && (
              <>
                <strong>Свободные очки навыков</strong>{" "}
                {free
                  .map(({ key, remaining }) => title[key] + " +" + remaining)
                  .join(" · ")}
              </>
            )}
          </div>
        )}
        <div className="attributes">
          {groups.map(({ key: k, skills }) => {
            const modified = get(k) !== h.base[k];
            return (
              <section className="attribute" key={k}>
                <div className="attributeHead">
                  <div className="orb">{play ? value(k) : baseInput(k)}</div>
                  <div className="attributeName">
                    {check(k)}
                    <div>
                      {k}
                      {!play && modified && <> · Итог {value(k)}</>}
                    </div>
                  </div>
                  {gear(k)}
                </div>
                {skills.filter((a) => !h.custom[a]?.hidden).map(skill)}
              </section>
            );
          })}
        </div>
        {!play && (
          <p className="sheetHint">
            Стартовый набор — {pool.join(", ")}. Обычно на навыки дают столько
            очков, сколько у основного атрибута. Значения можно менять свободно.
          </p>
        )}
      </>
    ),
    Состояния: (
      <>
        {!rows.length && <p>Нет активных эффектов</p>}
        {rows.map((r) => (
          <div key={r.id} className="wrap">
            <SymbolIcon value={r.icon} /> {r.name}{" "}
            {r.duration === "Раунды" && r.left}
            <Quick h={h} r={r} />
          </div>
        ))}
      </>
    ),
    Избранное: (
      <>
        {!h.rows.some((r) => r.fav) && (
          <p>Отметьте звёздочкой предмет или способность.</p>
        )}
        {h.rows
          .filter((r) => r.fav)
          .map((r) => (
            <div key={r.id} className="wrap">
              <button
                className="favoriteLink"
                onClick={() => jump(r)}
                title={"Открыть · " + r.kind}
              >
                <SymbolIcon value={r.icon} /> {r.name}
                {r.kind === "Инвентарь" ? " × " + r.qty : ""}
              </button>
              <Quick h={h} r={r} />
            </div>
          ))}
      </>
    ),
  };
  return (
    <>
      {battle && (
        <header>
          <h2>{h.round ? "Раунд " + h.round : "Сражение"}</h2>
          <button
            className="primary"
            onClick={() => edit("Раунд " + (h.round + 1), (x) => round(x))}
          >
            {h.round ? "Следующий раунд" : "Начать бой"}
          </button>
          {!!h.round && (
            <button onClick={() => edit("Конец боя", (x) => round(x, true))}>
              Завершить
            </button>
          )}
        </header>
      )}
      <div className="resources">
        {Object.entries(h.current)
          .filter(([k]) => !h.custom[k]?.hidden)
          .map(([k, n]) => {
            const max = get(k + "_MAX"),
              { Icon, color } = resourceStyle(k, h.custom[k]?.color);
            return (
              <section
                key={k}
                style={{ "--res": color } as React.CSSProperties}
              >
                <div className="line">
                  <Icon />
                  <button
                    className="grow left"
                    aria-label={"Справка · " + title[k]}
                    onClick={() => explain(k)}
                  >
                    {title[k]}
                    {k !== "HP" && h.temp[k] ? " +" + h.temp[k] : ""}
                  </button>
                  {gear(k + "_MAX", title[k])}
                </div>
                <ResourceBar
                  label={title[k]}
                  current={n}
                  max={max}
                  temporary={k === "HP" ? Math.max(0, h.temp.HP ?? 0) : 0}
                />
                <div className="line">
                  <button
                    aria-label={"Уменьшить " + title[k]}
                    onClick={() =>
                      edit(title[k] + " −1", (x) => adjustResource(x, k, -1))
                    }
                  >
                    <Minus />
                  </button>
                  <N label={title[k]} v={n} set={(a) => setCurrent(k, a)} />
                  <small>/ {max}</small>
                  <button
                    disabled={n >= max}
                    aria-label={"Увеличить " + title[k]}
                    onClick={() =>
                      edit(title[k] + " +1", (x) => adjustResource(x, k, 1))
                    }
                  >
                    <Plus />
                  </button>
                </div>
                {k === "HP" && (
                  <div className="temporaryHP">
                    <span>Временное здоровье</span>
                    <N
                      label="Временное здоровье"
                      v={h.temp.HP ?? 0}
                      set={(v) =>
                        edit("Временное здоровье · " + Math.max(0, v), (x) => {
                          x.temp.HP = Math.max(0, v);
                        })
                      }
                    />
                  </div>
                )}
              </section>
            );
          })}
      </div>
      {h.current.HP <= 0 && <p className="warn">Потеря сознания</p>}
      {h.current.SAN <= get("SAN_MAX") / 2 && (
        <p className="warn">
          {h.current.SAN <= 0 ? "Постоянная" : "Временная"} психическая травма ·
          уточните у мастера
        </p>
      )}
      {h.current.RES < 0 && (
        <p className="warn">Усталость · штраф {h.current.RES}</p>
      )}
      {battle ? (
        <>
          {metrics}
          <div className="wrap">
            <Check
              label="Основное использовано"
              v={h.main}
              set={(v) =>
                edit("Основное действие", (x) => {
                  x.main = v;
                })
              }
            />
            <Check
              label="Бонусное использовано"
              v={h.bonus}
              set={(v) =>
                edit("Бонусное действие", (x) => {
                  x.bonus = v;
                })
              }
            />
            <button
              onClick={() =>
                edit("Отдых", (x) => {
                  x.main = true;
                  change(
                    x,
                    "RES",
                    Math.min(get("RES_MAX"), x.current.RES + x.rest),
                  );
                  if (x.tick)
                    x.rows.forEach((r) => {
                      if (r.duration === "До отдыха") r.on = false;
                    });
                })
              }
            >
              Отдых
            </button>
            <button onClick={() => undo().catch(report)}>
              <RotateCcw />
              Отмена
            </button>
          </div>
          {blocks.Состояния}
          <h3>Быстрые действия</h3>
          {h.rows
            .filter(
              (r) =>
                r.kind === "Способности" || (r.kind === "Инвентарь" && r.qty),
            )
            .map((r) => (
              <div className="wrap" key={r.id}>
                <b className="grow">
                  <SymbolIcon value={r.icon} /> {r.name}
                </b>
                <Quick h={h} r={r} />
                {r.details.Урон && (
                  <button onClick={() => roll(r.details.Урон)}>
                    <Dices />
                    Урон
                  </button>
                )}
              </div>
            ))}
          <CombatLog entries={h.log} />
        </>
      ) : (
        h.blocks
          .filter((k) => !h.hidden.includes(k))
          .map((k) => (
            <div key={k}>
              <h3>{k}</h3>
              {blocks[k]}
            </div>
          ))
      )}
      {formula && <Formula h={h} {...formula} close={() => show(undefined)} />}
      {help && (
        <Modal title={title[help]} close={() => explain("")}>
          <strong>
            {h.current[help]} из {get(help + "_MAX")}
          </strong>
          {help === "HP" && <span>Временное здоровье · {h.temp.HP ?? 0}</span>}
          <p>
            {resourceHelp[help] ||
              h.custom[help]?.desc ||
              "Дополнительный ресурс персонажа."}
          </p>
        </Modal>
      )}
    </>
  );
}
