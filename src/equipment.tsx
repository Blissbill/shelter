import { approve } from "./requests";
import { SymbolIcon } from "./icons";
import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  pointerWithin,
  closestCenter,
} from "@dnd-kit/core";
import {
  ChevronRight,
  Plus,
  GripVertical,
  Pencil,
  Shield,
  Hand,
  Footprints,
  Shirt,
  Gem,
  Circle,
  Diamond,
  Sword,
  ChevronsUp,
  Package,
  ScanFace,
  RectangleHorizontal,
  Backpack,
  Columns2,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { type Hero, type Row, entry, engine } from "./model";
import { edit } from "./db";
import {
  canonicalSlot,
  standard,
  slotNames,
  slotOf,
  equip,
  suitable,
} from "./slots";
import { Editor } from "./objects";
import { Modal } from "./ui";
import "./equipment.css";
const icons = [
  ScanFace,
  ChevronsUp,
  Shirt,
  RectangleHorizontal,
  Columns2,
  Gem,
  Backpack,
  Hand,
  Circle,
  Footprints,
  Sword,
  Shield,
];
function Mark({ slot }: { slot: string }) {
  const Icon =
    icons[standard.indexOf(slot)] ??
    (slot.startsWith("Кольцо") ? Circle : slot ? Diamond : Package);
  return <Icon strokeWidth={1.5} />;
}
function Figure({ selected }: { selected: string }) {
  const anchors = [
    [110, 32],
    [63, 97],
    [110, 115],
    [110, 191],
    [83, 307],
    [110, 74],
    [138, 98],
    [184, 203],
    [195, 231],
    [150, 414],
    [30, 226],
    [190, 226],
  ];
  const index = standard.indexOf(selected);
  const dot = anchors[index];
  return (
    <svg
      className="figure"
      viewBox="0 0 220 450"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <g id="limbs" strokeLinejoin="round">
          <path d="M88 74 66 81 53 99 56 116 74 112 86 99Z M57 119 74 115 64 156 49 153Z M48 157 63 161 39 212 27 206Z M26 211 38 216 37 232 33 229 30 242 21 240 19 227Z" />
          <path d="M78 207 107 220 97 290 75 293 70 245Z M75 299 97 295 98 313 85 322 75 314Z M76 320 86 328 97 319 91 352 82 398 69 398 68 350Z M69 404 83 404 83 421 54 427 51 422Z" />
        </g>
      </defs>
      <g stroke="#937959" opacity=".22">
        <circle cx="110" cy="214" r="103" />
        <circle cx="110" cy="214" r="98" />
        <path
          d="M110 3V445M0 214H220M9 115 211 313M9 313 211 115"
          strokeDasharray="3 5"
        />
      </g>
      <g
        fill="#302e2c"
        stroke="#c1a47d"
        strokeWidth="1.45"
        strokeLinejoin="round"
      >
        <use href="#limbs" />
        <use href="#limbs" transform="translate(220 0) scale(-1 1)" />
        <path d="M90 31 97 19 110 15 123 19 130 31 127 51 118 63 102 63 93 51Z M100 66 120 66 123 75 110 86 97 75Z" />
        <path d="M92 78 110 93 128 78 141 104 135 137 110 147 85 137 79 104Z M86 143 110 153 134 143 131 172 110 178 89 172Z M88 178 110 184 132 178 136 193 110 199 84 193Z M83 199 110 205 137 199 138 206 110 224 82 206Z" />
        <path d="M110 103 119 115 110 127 101 115Z" fill="#72313b" />
      </g>
      <g stroke="#967c5c">
        <path d="M92 35 110 40 128 35M110 40V55M85 114 99 115M135 114 121 115M95 158 110 163 125 158" />
      </g>
      {dot && (
        <g>
          <path
            d={
              "M" +
              (index < 5 || index === 10 ? 1 : 219) +
              " " +
              (index >= 10 ? 445 : 45 + (index % 5) * 90) +
              " L" +
              dot.join(" ")
            }
            stroke="#dbb57c"
            strokeDasharray="3 4"
          />
          <circle
            cx={dot[0]}
            cy={dot[1]}
            r="10"
            stroke="#dcad75"
            fill="#792b35"
          />
          <circle cx={dot[0]} cy={dot[1]} r="3" fill="#f3d09d" />
        </g>
      )}
    </svg>
  );
}
function Socket({
  name,
  rows,
  selected,
  drag,
  select,
}: {
  name: string;
  rows: Row[];
  selected: boolean;
  drag?: Row;
  select: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "slot:" + name });
  return (
    <button
      ref={setNodeRef}
      aria-label={"Слот · " + name}
      aria-pressed={selected}
      className={[
        "socket",
        selected ? "chosen" : "",
        rows.length ? "worn" : "",
        drag && suitable(drag, name) ? "fit" : "",
        isOver ? "over" : "",
      ].join(" ")}
      onClick={select}
    >
      <SymbolIcon value={rows[0]?.icon} fallback={<Mark slot={name} />} />
      <span>
        {name}
        <small>
          {rows.length
            ? rows[0].name + (rows.length > 1 ? " +" + (rows.length - 1) : "")
            : "Свободно"}
        </small>
      </span>
    </button>
  );
}
function Item({
  r,
  choose,
  selected,
}: {
  r: Row;
  choose: () => void;
  selected: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: r.id,
    disabled: r.qty <= 0,
  });
  return (
    <div
      ref={setNodeRef}
      className={
        "gearItem " +
        (selected ? "chosen " : "") +
        (isDragging ? "dragging" : "")
      }
    >
      <button
        className="handle"
        {...attributes}
        {...listeners}
        aria-label={"Перетащить · " + r.name}
      >
        <GripVertical />
      </button>
      <button className="inspectItem" onClick={choose}>
        <SymbolIcon value={r.icon} fallback={<Mark slot={slotOf(r)} />} />
        <span>
          {r.name}
          {r.qty !== 1 ? " × " + r.qty : ""}
          <small>
            {[r.on ? "Надето" : "", slotOf(r) || r.category || "Без слота"]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </span>
        <ChevronRight />
      </button>
    </div>
  );
}
export default function Equipment({ h, play }: { h: Hero; play: boolean }) {
  const [selected, select] = useState(""),
    [focus, focusItem] = useState(""),
    [drag, dragItem] = useState(""),
    [query, search] = useState(""),
    [only, filter] = useState(false),
    [draft, show] = useState<Row>(),
    [config, configure] = useState(false),
    [slot, setSlot] = useState("");
  const rows = h.rows.filter((r) => r.kind === "Инвентарь"),
    slots = slotNames(h),
    current = rows.find((r) => r.id === focus),
    dragged = rows.find((r) => r.id === drag);
  const worn = (s: string) => rows.filter((r) => r.on && slotOf(r) === s);
  const visible = rows.filter(
    (r) =>
      (!selected || !only || suitable(r, selected)) &&
      [r.name, r.category, r.slot]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const { title } = engine(h);
  const put = async (r: Row, s: string) => {
    if (!s) return;
    const others = worn(s).filter((a) => a.id !== r.id);
    if (
      others.length &&
      !(await approve(
        "Заменить предмет?",
        "Заменить " +
          others.map((a) => a.name).join(", ") +
          " на «" +
          r.name +
          "»?",
        "Заменить",
      ))
    )
      return;
    void edit(r.name + " → " + s, (x) => equip(x, r.id, s, true));
    select(s);
    focusItem(r.id);
    filter(false);
  };
  const inspect = (r: Row) => {
    focusItem(r.id);
    if (r.on || !selected) select(slotOf(r));
  };
  const socket = (s: string) => (
    <Socket
      key={s}
      name={s}
      rows={worn(s)}
      selected={s === selected}
      drag={dragged}
      select={() => {
        if (current && !current.on && selected !== s) {
          select(s);
          return;
        }
        const next = s === selected ? "" : s;
        select(next);
        focusItem(next ? (worn(next)[0]?.id ?? "") : "");
        filter(!!next);
        search("");
      }}
    />
  );
  const add = (s: string) => {
    const a = canonicalSlot(s);
    if (a && !slots.includes(a)) {
      void edit("Слот · " + a, (x) => {
        x.extraSlots.push(a);
      });
      setSlot("");
    }
  };
  const details = current && (
    <div className="gearDetails">
      <div className="wrap">
        <b className="grow">
          <SymbolIcon value={current.icon} /> {current.name}
        </b>
        {!play && (
          <button aria-label="Изменить предмет" onClick={() => show(current)}>
            <Pencil />
          </button>
        )}
        <button
          aria-label="Закрыть предмет"
          onClick={() => {
            focusItem("");
            select("");
            filter(false);
          }}
        >
          <X />
        </button>
      </div>
      {current.weight !== 0 && <small>Вес · {current.weight}</small>}
      {current.desc && <p>{current.desc}</p>}
      {current.mods.map((m) => (
        <div key={m.id} className="line">
          <span>{m.name || title[m.target]}</span>
          <span>{!m.on ? "Выкл" : m.value}</span>
        </div>
      ))}
      <div className="wrap">
        {current.on && (
          <button
            onClick={() =>
              edit("Снято · " + current.name, (x) => {
                x.rows.find((a) => a.id === current.id)!.on = false;
              })
            }
          >
            Снять
          </button>
        )}
        <select
          aria-label="Выбрать слот"
          value={selected}
          onChange={(e) => {
            select(e.target.value);
            filter(false);
          }}
        >
          <option value="">Выбрать слот</option>
          {slots.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {(!current.on || slotOf(current) !== selected) && (
          <button
            disabled={!selected || current.qty <= 0}
            className="primary"
            onClick={() => put(current, selected)}
          >
            Надеть
          </button>
        )}
      </div>
    </div>
  );
  return (
    <DndContext
      collisionDetection={(a) =>
        a.pointerCoordinates ? pointerWithin(a) : closestCenter(a)
      }
      onDragStart={(e) => dragItem(String(e.active.id))}
      onDragCancel={() => dragItem("")}
      onDragEnd={(e) => {
        dragItem("");
        if (e.over && dragged) put(dragged, String(e.over.id).slice(5));
      }}
    >
      <div className="gearLayout">
        <section className="paperDoll">
          <header>
            <h2>Снаряжение</h2>
            {!play && (
              <button
                aria-label="Настроить слоты"
                onClick={() => configure(true)}
              >
                <Settings2 />
              </button>
            )}
          </header>
          <div className="bodyMap">
            <div>{standard.slice(0, 5).map(socket)}</div>
            <Figure selected={selected} />
            <div>{standard.slice(5, 10).map(socket)}</div>
          </div>
          <div className="hands">{standard.slice(10).map(socket)}</div>
          {slots.length > 12 && (
            <div className="hands extras">{slots.slice(12).map(socket)}</div>
          )}
          {worn("").length > 0 && (
            <div className="wrap">
              Без слота{" "}
              {worn("").map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    select("");
                    inspect(r);
                  }}
                >
                  {r.name}
                </button>
              ))}
            </div>
          )}
          {selected && worn(selected).length > 1 && (
            <div className="wrap">
              {worn(selected).map((r) => (
                <button key={r.id} onClick={() => inspect(r)}>
                  {r.name}
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="pack">
          <header>
            <h2>Инвентарь</h2>
            {!play && (
              <button
                aria-label="Добавить предмет"
                onClick={() =>
                  show({ ...entry("Инвентарь", ""), slot: selected })
                }
              >
                <Plus />
              </button>
            )}
          </header>
          {details}
          <div className="gearSearch">
            <Search />
            <input
              placeholder="Найти предмет"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          {selected && (
            <button
              className="filterGear"
              aria-pressed={only}
              onClick={() => filter(!only)}
            >
              {only ? "Подходят · " + selected : "Все предметы"}
              <ChevronRight />
            </button>
          )}
          <div className="bagRows">
            {visible.map((r) => (
              <Item
                key={r.id}
                r={r}
                choose={() => inspect(r)}
                selected={focus === r.id}
              />
            ))}
            {!visible.length && (
              <p>
                {rows.length
                  ? "Нет подходящих предметов"
                  : "В инвентаре пока пусто."}
              </p>
            )}
          </div>
          <small>
            Выберите слот и предмет или перетащите предмет за ручку.
          </small>
          {rows.some((r) => r.on && r.mods.some((m) => m.on)) && (
            <div className="bonuses">
              <h3>Бонусы снаряжения</h3>
              {rows
                .filter((r) => r.on && r.qty > 0)
                .flatMap((r) =>
                  r.mods
                    .filter((m) => m.on)
                    .map((m) => (
                      <div className="line" key={m.id}>
                        <span>
                          {title[m.target]} · {r.name}
                        </span>
                        <b>{m.value}</b>
                      </div>
                    )),
                )}
            </div>
          )}
        </section>
      </div>
      <DragOverlay>
        {dragged && <div className="gearGhost">{dragged.name}</div>}
      </DragOverlay>
      {draft && <Editor h={h} initial={draft} close={() => show(undefined)} />}
      {config && (
        <Modal title="Дополнительные слоты" close={() => configure(false)}>
          <div className="wrap">
            <input
              className="grow"
              placeholder="Название слота"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
            />
            <button
              disabled={!slot.trim() || slots.includes(canonicalSlot(slot))}
              onClick={() => add(slot)}
            >
              Добавить
            </button>
          </div>
          <button
            onClick={() => {
              let n = 2;
              while (slots.includes("Кольцо " + n)) n++;
              add("Кольцо " + n);
            }}
          >
            Добавить кольцо
          </button>
          {slots.slice(12).map((s) => (
            <div key={s} className="line">
              {s}
              <button
                onClick={async () => {
                  if (
                    rows.some((r) => slotOf(r) === s) &&
                    !(await approve(
                      "Удалить слот «" + s + "»?",
                      "Связанные предметы будут сняты и останутся без слота.",
                      "Удалить",
                      true,
                    ))
                  )
                    return;
                  void edit("Удалён слот · " + s, (x) => {
                    x.extraSlots = x.extraSlots.filter((a) => a !== s);
                    x.rows
                      .filter((r) => r.kind === "Инвентарь" && slotOf(r) === s)
                      .forEach((r) => {
                        r.on = false;
                        r.slot = "";
                      });
                  });
                  select("");
                  filter(false);
                }}
              >
                Убрать
              </button>
            </div>
          ))}
        </Modal>
      )}
    </DndContext>
  );
}
