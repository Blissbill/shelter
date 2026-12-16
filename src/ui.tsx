import { calc } from "./engine";
import { spaced, inferRule } from "./expression";
import { useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Trash2, Plus, UserRound, Upload, ImagePlus } from "lucide-react";
import { type Hero, id, engine } from "./model";
import { edit, report } from "./db";
export function Modal({
  title,
  result,
  editor,
  close,
  children,
}: {
  title: string;
  result?: string;
  editor?: boolean;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          className={editor ? "modal entryModal" : "modal"}
          onOpenAutoFocus={(event) => {
            const input =
              event.currentTarget instanceof HTMLElement &&
              event.currentTarget.querySelector<HTMLInputElement>(
                "[data-initial-focus]",
              );
            if (input) {
              event.preventDefault();
              input.focus();
              input.select();
            }
          }}
          aria-describedby={undefined}
        >
          <header>
            <Dialog.Title>{title}</Dialog.Title>
            {result !== undefined && (
              <output aria-label="Итог" className="calcTotal">
                {result}
              </output>
            )}
            <Dialog.Close aria-label="Закрыть">
              <X />
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function N({
  v,
  set,
  label,
}: {
  v: number;
  set: (n: number) => void;
  label: string;
}) {
  return (
    <input
      key={v}
      type="number"
      step="any"
      aria-label={label}
      defaultValue={v}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      onBlur={(e) => {
        const n = e.target.valueAsNumber;
        if (Number.isFinite(n) && n !== v) set(n);
        else e.target.value = String(v);
      }}
    />
  );
}
export function Select({
  v,
  set,
  items,
}: {
  v: string;
  set: (v: string) => void;
  items: string[];
}) {
  return (
    <select value={v} onChange={(e) => set(e.target.value)}>
      {items.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
export function Check({
  v,
  set,
  label,
}: {
  v: boolean;
  set: (b: boolean) => void;
  label: string;
}) {
  return (
    <label className="line">
      <input
        type="checkbox"
        checked={v}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );
}
export function Modifiers({
  mods,
  update,
  h,
  target,
  source,
}: {
  mods: Hero["mods"];
  update: (m: Hero["mods"]) => void;
  h: Hero;
  target?: string;
  source: string;
}) {
  const { forms, title } = engine(h);
  return (
    <>
      <h3>Модификаторы</h3>
      {mods.map((m, i) => {
        const patch = (p: Partial<typeof m>) =>
          update(mods.map((x) => (x === m ? { ...m, ...p } : x)));
        return (
          <section key={m.id}>
            <div className="line">
              <input
                type="checkbox"
                checked={m.on}
                onChange={() => patch({ on: !m.on })}
              />
              <input
                placeholder="Название"
                value={m.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
              <button
                aria-label="Удалить модификатор"
                onClick={() => update(mods.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </button>
            </div>
            {!target && (
              <select
                value={m.target}
                onChange={(e) => patch({ target: e.target.value })}
              >
                {Object.keys(forms).map((k) => (
                  <option key={k} value={k}>
                    {title[k]}
                  </option>
                ))}
              </select>
            )}
            <input
              placeholder="Число или формула"
              value={m.value}
              onBlur={() => patch({ value: spaced(m.value) })}
              onChange={(e) => patch({ value: e.target.value })}
            />
            <input
              placeholder="Описание"
              value={m.desc}
              onChange={(e) => patch({ desc: e.target.value })}
            />
          </section>
        );
      })}
      <button
        onClick={() =>
          update([
            ...mods,
            {
              id: id(),
              name: "",
              desc: "",
              target: target ?? "INIT",
              value: "0",
              on: true,
              source,
            },
          ])
        }
      >
        <Plus />
        Модификатор
      </button>
    </>
  );
}
export function Formula({
  h,
  k,
  close,
  view,
}: {
  h: Hero;
  k: string;
  close: () => void;
  view: boolean;
}) {
  const standard = engine(h).forms[k] ?? "0";
  const prior = h.rules[k];
  const [text, setText] = useState(
    spaced(!prior || prior.mode === "Авто" ? standard : prior.value),
  );
  const [mods, update] = useState(h.mods.filter((m) => m.target === k));
  const [q, search] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const rule = inferRule(text, standard);
  function apply(x: Hero) {
    if (rule) x.rules[k] = rule;
    else delete x.rules[k];
    x.mods = [...x.mods.filter((m) => m.target !== k), ...mods];
  }
  const draft = { ...h, rules: { ...h.rules } };
  apply(draft);
  const e = engine(draft);
  const active = e.mods.filter((m) => m.target === k);
  const linked = active.filter((m) => !mods.some((a) => a.id === m.id));
  let total: number | undefined,
    base: number | undefined,
    error = "",
    substitution = "";
  const amount = (expr: string) => calc(expr, e.get);
  const resolved = (expr: string) =>
    spaced(expr).replace(/\[([\w.]+)\]/g, (_, s) => {
      const n = e.get(s.toUpperCase());
      return n < 0 ? "(" + n + ")" : String(n);
    });
  try {
    total = e.get(k);
    base = rule?.mode === "Число" ? Number(text) : amount(text);
    substitution = resolved(text);
    if (active.length && /[+*/-]/.test(substitution))
      substitution = "(" + substitution + ")";
    for (const m of active) {
      const n = amount(m.value);
      substitution += (n < 0 ? " - " : " + ") + Math.abs(n);
    }
    Object.keys(e.title).forEach(e.get);
    for (const m of mods) if (!m.on) amount(m.value);
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }
  const insert = (token: string) => {
    const el = field.current;
    if (!el) return;
    const a = el.selectionStart ?? text.length,
      b = el.selectionEnd ?? a;
    const piece = token;
    setText(text.slice(0, a) + piece + text.slice(b));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + piece.length, a + piece.length);
    });
  };
  const patch = (mid: string, p: Partial<Hero["mods"][number]>) =>
    update(mods.map((m) => (m.id === mid ? { ...m, ...p } : m)));
  const explanation = (m: Hero["mods"][number]) => (
    <div className="calcRow" key={m.id}>
      <span>
        {m.name || h.rows.find((r) => r.id === m.source)?.name || "Бонус"}
      </span>
      <code>{spaced(m.value)}</code>
    </div>
  );
  return (
    <Modal
      title={k.endsWith("_MAX") ? e.title[k] : e.title[k] + " · " + k}
      close={close}
      result={error ? "—" : String(total)}
    >
      <div className="calculation">
        {view ? (
          <>
            <code>{spaced(text)}</code>
            {active.map(explanation)}
          </>
        ) : (
          <>
            <div className="calcRow">
              <label htmlFor="formula">
                {k.endsWith("_MAX") ? "Максимум" : "Базовое значение"}
              </label>
              <button
                className="addBonus"
                onClick={() =>
                  update([
                    ...mods,
                    {
                      id: id(),
                      name: "",
                      target: k,
                      desc: "",
                      on: true,
                      value: "0",
                      source: "manual",
                    },
                  ])
                }
              >
                <Plus />
                Бонус
              </button>
            </div>
            <div className="expression">
              <span aria-hidden="true">ƒ</span>
              <input
                id="formula"
                ref={field}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!error}
                value={text}
                onChange={(ev) => setText(ev.target.value)}
                onBlur={() => {
                  if (!error) setText(spaced(text));
                }}
              />
              <output>{base ?? "—"}</output>
            </div>
            <details className="palette">
              <summary>Переменные</summary>
              <input
                placeholder="Найти показатель"
                value={q}
                onChange={(ev) => search(ev.target.value)}
              />
              <div className="variables">
                {Object.entries(e.title)
                  .filter(([a, b]) =>
                    (a + b).toLowerCase().includes(q.toLowerCase()),
                  )
                  .map(([a, b]) => (
                    <button key={a} onClick={() => insert("[" + a + "]")}>
                      {b} [{a}]
                    </button>
                  ))}
              </div>
            </details>
            {mods.map((m, i) => (
              <div className="bonus" key={m.id}>
                <div className="calcRow">
                  <input
                    aria-label={"Название бонуса " + (i + 1)}
                    placeholder="Название бонуса"
                    value={m.name}
                    onChange={(ev) => patch(m.id, { name: ev.target.value })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      aria-label="Бонус включён"
                      checked={m.on}
                      onChange={() => patch(m.id, { on: !m.on })}
                    />
                  </label>
                  <button
                    aria-label="Удалить бонус"
                    onClick={() => update(mods.filter((x) => x.id !== m.id))}
                  >
                    <X />
                  </button>
                </div>
                <div className="expression">
                  <span>ƒ</span>
                  <input
                    aria-label={"Бонус " + (i + 1)}
                    placeholder="Число или формула"
                    value={m.value}
                    onChange={(ev) => patch(m.id, { value: ev.target.value })}
                    onBlur={() => {
                      if (!error) patch(m.id, { value: spaced(m.value) });
                    }}
                  />
                </div>
                <details>
                  <summary>Описание</summary>
                  <input
                    placeholder="Описание"
                    value={m.desc}
                    onChange={(ev) => patch(m.id, { desc: ev.target.value })}
                  />
                </details>
              </div>
            ))}
            {linked.map(explanation)}
          </>
        )}
        {error ? (
          <p className="warn" role="alert">
            {error}
          </p>
        ) : (
          <strong className="equation">
            {substitution} = {total}
          </strong>
        )}
      </div>
      {!view && (
        <footer>
          <button disabled={!rule} onClick={() => setText(spaced(standard))}>
            Вернуть базовое
          </button>
          <button
            className="primary"
            disabled={!!error}
            onClick={() => {
              void edit("Расчёт · " + e.title[k], apply);
              close();
            }}
          >
            Сохранить
          </button>
        </footer>
      )}
    </Modal>
  );
}

export function Picture({
  src,
  set,
  portrait = false,
}: {
  src: string;
  set: (s: string) => void;
  portrait?: boolean;
}) {
  const [scale, zoom] = useState(1),
    [x, pan] = useState(0.5),
    [y, tilt] = useState(0.5),
    [img, load] = useState<HTMLImageElement>();
  const file = useRef<HTMLInputElement>(null),
    preview = useRef<HTMLCanvasElement>(null);
  const label = portrait ? "Портрет" : "Изображение";
  return (
    <div className={"pictureControl" + (portrait ? " profilePhoto" : "")}>
      <input
        hidden
        ref={file}
        type="file"
        accept="image/*"
        aria-label={label}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const i = new Image();
          i.src = URL.createObjectURL(f);
          try {
            await i.decode();
            zoom(1);
            pan(0.5);
            tilt(0.5);
            load(i);
          } catch {
            report(Error("Не удалось открыть изображение"));
          } finally {
            URL.revokeObjectURL(i.src);
          }
        }}
      />
      <button
        type="button"
        className="pictureButton"
        onClick={() => file.current?.click()}
      >
        {src ? (
          <img alt="" src={src} />
        ) : (
          <span className="picturePlaceholder">
            {portrait ? <UserRound /> : <ImagePlus />}
          </span>
        )}
        <span>
          <Upload />
          {src
            ? "Заменить"
            : portrait
              ? "Загрузить портрет"
              : "Добавить изображение"}
        </span>
      </button>
      {src && (
        <button
          type="button"
          className="removePicture"
          aria-label="Убрать изображение"
          title="Убрать изображение"
          onClick={() => set("")}
        >
          <Trash2 />
        </button>
      )}
      {img && (
        <Modal title="Обрезка изображения" close={() => load(undefined)}>
          <div className="cropGrid">
            <canvas
              width="512"
              height="512"
              ref={(c) => {
                preview.current = c;
                if (!c) return;
                const f = Math.max(512 / img.width, 512 / img.height) * scale,
                  w = f * img.width,
                  t = f * img.height;
                const context = c.getContext("2d");
                context?.clearRect(0, 0, 512, 512);
                context?.drawImage(img, (512 - w) * x, (512 - t) * y, w, t);
              }}
            />
            <div>
              {[scale, x, y].map((v, i) => (
                <label key={i}>
                  {["Масштаб", "По горизонтали", "По вертикали"][i]}
                  <input
                    type="range"
                    min={i ? 0 : 1}
                    max={i ? 1 : 4}
                    step=".01"
                    value={v}
                    onChange={(e) => [zoom, pan, tilt][i](+e.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>
          <footer>
            <button onClick={() => load(undefined)}>Отмена</button>
            <button
              className="primary"
              onClick={() => {
                if (preview.current)
                  set(preview.current.toDataURL("image/webp", 0.84));
                load(undefined);
              }}
            >
              Применить обрезку
            </button>
          </footer>
        </Modal>
      )}
    </div>
  );
}
