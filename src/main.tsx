/// <reference types="vite-plugin-pwa/client" />
import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import {
  Users,
  ScrollText,
  UserRound,
  Sparkles,
  Backpack,
  Shield,
  Flame,
  Swords,
  BookOpen,
  Settings,
  Dices,
  Undo2,
  Menu,
  Download,
  ChevronRight,
} from "lucide-react";
import { useGame, edit, report, set, flush, undo } from "./db";
import { Requests } from "./requests";
import { Sheet, Profile, resourceStyle } from "./sheet";
import { Library, Settings as Preferences, restore, download } from "./library";
const Equipment = lazy(() => import("./equipment"));
const Objects = lazy(() =>
  import("./objects").then((m) => ({ default: m.Objects })),
);
import { engine, type Row } from "./model";
import { groups } from "./system";
import { roll } from "./engine";
import { Modal, Check, Select, N } from "./ui";
import "@fontsource/cormorant-garamond/cyrillic-600.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/pt-sans/cyrillic-400.css";
import "@fontsource/pt-sans/latin-400.css";
import "./style.css";
const tabs = [
  "Персонажи",
  "Основной лист",
  "Персонаж",
  "Способности",
  "Инвентарь",
  "Снаряжение",
  "Эффекты",
  "Сражение",
  "Заметки",
  "Настройки",
];
const icons = [
  Users,
  ScrollText,
  UserRound,
  Sparkles,
  Backpack,
  Shield,
  Flame,
  Swords,
  BookOpen,
  Settings,
];
const update = registerSW({
  onNeedRefresh() {
    window.dispatchEvent(new Event("ready-update"));
  },
  onRegisterError: report,
});
const positions: Record<number, number> = {};
function App() {
  const { hero: h, error, status } = useGame(),
    [page, show] = useState(1),
    [play, mode] = useState(false),
    [mini, collapse] = useState(false),
    [dice, dialog] = useState(false),
    [expr, input] = useState("1d20"),
    [ready, notify] = useState(false),
    [wake, lock] = useState(false);
  const [prefs, configure] = useState<{
    size: number;
    dense: boolean;
    portrait: string;
  }>(
    JSON.parse(localStorage.getItem("prefs") || "null") ?? {
      size: 16,
      dense: false,
      portrait: "Компактный",
    },
  );
  useEffect(() => {
    localStorage.setItem("prefs", JSON.stringify(prefs));
    document.documentElement.style.fontSize = prefs.size + "px";
  }, [prefs]);
  useEffect(() => {
    restore().catch(report);
    window.addEventListener("ready-update", () => notify(true));
  }, []);
  useEffect(() => {
    let token: WakeLockSentinel | undefined;
    const request = async () => {
      if (wake && !document.hidden)
        token = await navigator.wakeLock.request("screen");
    };
    const run = () => request().catch(report);
    void run();
    document.addEventListener("visibilitychange", run);
    return () => {
      document.removeEventListener("visibilitychange", run);
      void token?.release();
    };
  }, [wake]);
  const [target, focusRow] = useState<string>();
  function go(n: number, rowId?: string) {
    focusRow(rowId);
    positions[page] = scrollY;
    show(n);
    if (!rowId)
      requestAnimationFrame(() => window.scrollTo(0, positions[n] ?? 0));
  }
  function cast(s: string) {
    if (!h) return;
    input(s);
    dialog(true);
    try {
      const result = roll(s, engine(h).get),
        line =
          s +
          " → " +
          result.dice.join(" + ") +
          " · поправка " +
          result.bonus +
          " = " +
          result.total;
      void edit(line, (x) => {
        x.rolls = [line, ...x.rolls].slice(0, 100);
      });
    } catch (e) {
      report(e);
    }
  }
  const library = !h || page === 0;
  const resourceTitles = h && page !== 1 ? engine(h).title : {};
  return (
    <div
      className={
        (mini ? "mini " : "") +
        (prefs.dense ? "dense " : "") +
        (library ? "alone" : "")
      }
    >
      <aside>
        <div className="brand">
          <img src={import.meta.env.BASE_URL + "icon192.png"} />
          <span>SHELTER</span>
        </div>
        {!library && (
          <nav>
            {tabs.map((t, i) => {
              if (i === 0) return null;
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  title={t}
                  aria-label={t}
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  <span>{t}</span>
                </button>
              );
            })}
          </nav>
        )}
      </aside>
      <main>
        {library ? (
          <Library
            go={() => {
              positions[1] = 0;
              go(1);
            }}
          />
        ) : (
          <>
            <div className="toolbar wrap">
              <button
                aria-label="Меню"
                className="menu"
                onClick={() => collapse(!mini)}
              >
                <Menu />
              </button>
              <button
                className="libraryLink"
                title="Персонажи"
                aria-label="Персонажи"
                onClick={() => go(0)}
              >
                <Users />
                <span>Персонажи</span>
              </button>
              <small className="grow">{status}</small>
              <button
                aria-label="Отменить действие"
                onClick={() => undo().catch(report)}
              >
                <Undo2 />
              </button>
              <button
                aria-label="Экспорт"
                onClick={async () => {
                  await flush();
                  download(useGame.getState().hero ?? h);
                }}
              >
                <Download />
              </button>
              <button onClick={() => mode(!play)}>
                {play ? "Игра" : "Редактирование"}
                <ChevronRight />
              </button>
              <button className="primary" onClick={() => dialog(true)}>
                <Dices />
                Кубы
              </button>
            </div>
            <header className="identity">
              {h.portrait && prefs.portrait !== "Скрытый" ? (
                <img
                  className={prefs.portrait === "Полный" ? "portrait" : ""}
                  src={h.portrait}
                />
              ) : (
                <div className="sigil">{h.name[0]}</div>
              )}
              <div className="grow">
                <h1>{h.name}</h1>
                <small>
                  {[h.profile.Раса, h.profile.Класс, h.profile.Уровень]
                    .filter(Boolean)
                    .join(" · ") || "SHELTER"}
                </small>
              </div>
              {page !== 1 && (
                <div className="wrap resourceSummary">
                  {Object.entries(h.current)
                    .filter(([k]) => !h.custom[k]?.hidden)
                    .map(([k, n]) => {
                      const { Icon, color } = resourceStyle(
                        k,
                        h.custom[k]?.color,
                      );
                      const label = resourceTitles[k] ?? k;
                      return (
                        <button
                          key={k}
                          title={label}
                          aria-label={label + " " + n}
                          onClick={() => go(1)}
                        >
                          <Icon aria-hidden="true" color={color} />
                          {n}
                        </button>
                      );
                    })}
                </div>
              )}
            </header>
            <div key={h.id + page}>
              {page === 1 || page === 7 ? (
                <Sheet
                  {...{ h, play, battle: page === 7, roll: cast }}
                  jump={(r) => go(tabs.indexOf(r.kind), r.id)}
                />
              ) : page === 2 ? (
                <fieldset disabled={play}>
                  <Profile h={h} />
                </fieldset>
              ) : page === 9 ? (
                <>
                  <section>
                    <h3>Приложение · 1.0</h3>
                    <div className="wrap">
                      <label>
                        Размер текста{" "}
                        <N
                          label="Размер текста"
                          v={prefs.size}
                          set={(size) =>
                            configure({
                              ...prefs,
                              size: Math.max(14, Math.min(28, size)),
                            })
                          }
                        />
                      </label>
                      <Check
                        label="Плотный вид"
                        v={prefs.dense}
                        set={(dense) => configure({ ...prefs, dense })}
                      />
                      <Select
                        items={["Компактный", "Скрытый", "Полный"]}
                        v={prefs.portrait}
                        set={(portrait) => configure({ ...prefs, portrait })}
                      />
                      {"wakeLock" in navigator && (
                        <Check label="Не выключать экран" v={wake} set={lock} />
                      )}
                      <button
                        onClick={() =>
                          navigator.serviceWorker
                            ?.getRegistration()
                            .then((r) => r?.update())
                            .catch(report)
                        }
                      >
                        Проверить обновления
                      </button>
                    </div>
                  </section>
                  <Preferences h={h} />
                </>
              ) : page === 5 ? (
                <Equipment h={h} play={play} />
              ) : (
                <Objects
                  h={h}
                  gear={false}
                  target={target}
                  kind={tabs[page] as Row["kind"]}
                  play={play}
                />
              )}
            </div>
            {dice && (
              <Modal title="Бросок кубов" close={() => dialog(false)}>
                <div className="wrap">
                  {[4, 6, 8, 10, 12, 20, 100].map((n) => (
                    <button key={n} onClick={() => cast("1d" + n)}>
                      d{n}
                    </button>
                  ))}
                </div>
                <details>
                  <summary>Проверка характеристики или навыка</summary>
                  <div className="variables">
                    {Object.entries(groups).map(([k, g]) => (
                      <div key={k}>
                        <button
                          onClick={() => cast(h.check + " + [" + k + "]")}
                        >
                          {engine(h).title[k]}
                        </button>
                        {[
                          ...Object.keys(g),
                          ...Object.keys(h.custom).filter(
                            (a) =>
                              h.custom[a].parent === k && !h.custom[a].hidden,
                          ),
                        ].map((a) => (
                          <button
                            key={a}
                            onClick={() => cast(h.check + " + [" + a + "]")}
                          >
                            {engine(h).title[a]}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </details>
                <input value={expr} onChange={(e) => input(e.target.value)} />
                <button className="primary" onClick={() => cast(expr)}>
                  Бросить
                </button>
                {h.rolls.map((s, i) => (
                  <button key={i} onClick={() => cast(s.split(" → ")[0])}>
                    {s}
                  </button>
                ))}
              </Modal>
            )}
          </>
        )}
        {ready && (
          <button
            onClick={async () => {
              await flush();
              if (!useGame.getState().error) await update(true);
            }}
          >
            Установить обновление
          </button>
        )}
        {error && (
          <button
            className="error"
            role="alert"
            onClick={() => set({ error: "" })}
          >
            {error} ×
          </button>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<p>Загрузка…</p>}>
    <App />
    <Requests />
  </Suspense>,
);
