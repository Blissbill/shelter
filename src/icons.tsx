import { useState, type ReactNode } from "react";
import {
  Sword,
  Swords,
  Axe,
  BowArrow,
  Shield,
  ShieldCheck,
  Crown,
  Shirt,
  Hand,
  Footprints,
  Backpack,
  HardHat,
  Gem,
  Diamond,
  Coins,
  KeyRound,
  LockKeyhole,
  Watch,
  Hourglass,
  ScrollText,
  BookOpen,
  Shell,
  Feather,
  Music,
  Map,
  Compass,
  Telescope,
  Pickaxe,
  Hammer,
  Package,
  Tent,
  Flashlight,
  Mountain,
  TreePine,
  Anchor,
  PawPrint,
  FlaskConical,
  FlaskRound,
  Bandage,
  Droplet,
  Leaf,
  Sprout,
  Flower2,
  Soup,
  Apple,
  Beef,
  Fish,
  Wine,
  Flame,
  Snowflake,
  Zap,
  Moon,
  Sun,
  Sparkles,
  WandSparkles,
  Ghost,
  Eye,
  Skull,
  Bone,
  HeartPulse,
  ImagePlus,
  X,
} from "lucide-react";
import "./icons.css";
const icons = [
  { group: "Снаряжение", id: "lucide:Sword", label: "Меч", Icon: Sword },
  { group: "Снаряжение", id: "lucide:Swords", label: "Клинки", Icon: Swords },
  { group: "Снаряжение", id: "lucide:Axe", label: "Топор", Icon: Axe },
  { group: "Снаряжение", id: "lucide:BowArrow", label: "Лук", Icon: BowArrow },
  { group: "Снаряжение", id: "lucide:Shield", label: "Щит", Icon: Shield },
  {
    group: "Снаряжение",
    id: "lucide:ShieldCheck",
    label: "Защита",
    Icon: ShieldCheck,
  },
  { group: "Снаряжение", id: "lucide:Crown", label: "Корона", Icon: Crown },
  { group: "Снаряжение", id: "lucide:Shirt", label: "Доспех", Icon: Shirt },
  { group: "Снаряжение", id: "lucide:Hand", label: "Перчатки", Icon: Hand },
  {
    group: "Снаряжение",
    id: "lucide:Footprints",
    label: "Обувь",
    Icon: Footprints,
  },
  {
    group: "Снаряжение",
    id: "lucide:Backpack",
    label: "Рюкзак",
    Icon: Backpack,
  },
  { group: "Снаряжение", id: "lucide:HardHat", label: "Шлем", Icon: HardHat },
  { group: "Сокровища", id: "lucide:Gem", label: "Самоцвет", Icon: Gem },
  {
    group: "Сокровища",
    id: "lucide:Diamond",
    label: "Кристалл",
    Icon: Diamond,
  },
  { group: "Сокровища", id: "lucide:Coins", label: "Монеты", Icon: Coins },
  { group: "Сокровища", id: "lucide:KeyRound", label: "Ключ", Icon: KeyRound },
  {
    group: "Сокровища",
    id: "lucide:LockKeyhole",
    label: "Замок",
    Icon: LockKeyhole,
  },
  { group: "Сокровища", id: "lucide:Watch", label: "Часы", Icon: Watch },
  {
    group: "Сокровища",
    id: "lucide:Hourglass",
    label: "Песочные часы",
    Icon: Hourglass,
  },
  {
    group: "Сокровища",
    id: "lucide:ScrollText",
    label: "Свиток",
    Icon: ScrollText,
  },
  { group: "Сокровища", id: "lucide:BookOpen", label: "Книга", Icon: BookOpen },
  { group: "Сокровища", id: "lucide:Shell", label: "Раковина", Icon: Shell },
  { group: "Сокровища", id: "lucide:Feather", label: "Перо", Icon: Feather },
  { group: "Сокровища", id: "lucide:Music", label: "Музыка", Icon: Music },
  { group: "Поход", id: "lucide:Map", label: "Карта", Icon: Map },
  { group: "Поход", id: "lucide:Compass", label: "Компас", Icon: Compass },
  {
    group: "Поход",
    id: "lucide:Telescope",
    label: "Подзорная труба",
    Icon: Telescope,
  },
  { group: "Поход", id: "lucide:Pickaxe", label: "Кирка", Icon: Pickaxe },
  { group: "Поход", id: "lucide:Hammer", label: "Молот", Icon: Hammer },
  { group: "Поход", id: "lucide:Package", label: "Ящик", Icon: Package },
  { group: "Поход", id: "lucide:Tent", label: "Палатка", Icon: Tent },
  {
    group: "Поход",
    id: "lucide:Flashlight",
    label: "Фонарь",
    Icon: Flashlight,
  },
  { group: "Поход", id: "lucide:Mountain", label: "Горы", Icon: Mountain },
  { group: "Поход", id: "lucide:TreePine", label: "Дерево", Icon: TreePine },
  { group: "Поход", id: "lucide:Anchor", label: "Якорь", Icon: Anchor },
  { group: "Поход", id: "lucide:PawPrint", label: "Следы", Icon: PawPrint },
  {
    group: "Припасы",
    id: "lucide:FlaskConical",
    label: "Зелье",
    Icon: FlaskConical,
  },
  {
    group: "Припасы",
    id: "lucide:FlaskRound",
    label: "Эликсир",
    Icon: FlaskRound,
  },
  { group: "Припасы", id: "lucide:Bandage", label: "Бинт", Icon: Bandage },
  { group: "Припасы", id: "lucide:Droplet", label: "Вода", Icon: Droplet },
  { group: "Припасы", id: "lucide:Leaf", label: "Травы", Icon: Leaf },
  { group: "Припасы", id: "lucide:Sprout", label: "Росток", Icon: Sprout },
  { group: "Припасы", id: "lucide:Flower2", label: "Цветок", Icon: Flower2 },
  { group: "Припасы", id: "lucide:Soup", label: "Похлёбка", Icon: Soup },
  { group: "Припасы", id: "lucide:Apple", label: "Яблоко", Icon: Apple },
  { group: "Припасы", id: "lucide:Beef", label: "Мясо", Icon: Beef },
  { group: "Припасы", id: "lucide:Fish", label: "Рыба", Icon: Fish },
  { group: "Припасы", id: "lucide:Wine", label: "Вино", Icon: Wine },
  { group: "Магия", id: "lucide:Flame", label: "Огонь", Icon: Flame },
  { group: "Магия", id: "lucide:Snowflake", label: "Лёд", Icon: Snowflake },
  { group: "Магия", id: "lucide:Zap", label: "Молния", Icon: Zap },
  { group: "Магия", id: "lucide:Moon", label: "Луна", Icon: Moon },
  { group: "Магия", id: "lucide:Sun", label: "Солнце", Icon: Sun },
  { group: "Магия", id: "lucide:Sparkles", label: "Чары", Icon: Sparkles },
  {
    group: "Магия",
    id: "lucide:WandSparkles",
    label: "Волшебная палочка",
    Icon: WandSparkles,
  },
  { group: "Магия", id: "lucide:Ghost", label: "Дух", Icon: Ghost },
  { group: "Магия", id: "lucide:Eye", label: "Глаз", Icon: Eye },
  { group: "Магия", id: "lucide:Skull", label: "Череп", Icon: Skull },
  { group: "Магия", id: "lucide:Bone", label: "Кость", Icon: Bone },
  {
    group: "Магия",
    id: "lucide:HeartPulse",
    label: "Лечение",
    Icon: HeartPulse,
  },
];
const index = new globalThis.Map(icons.map((i) => [i.id, i]));
const categories = ["Все", ...new Set(icons.map((i) => i.group))];
const keywords: Record<string, string> = {
  Доспех: "броня кираса одежда",
  Обувь: "сапоги ботинки",
  Зелье: "флакон бутылка алхимия",
  Лечение: "здоровье сердце",
  Монеты: "золото деньги",
  Самоцвет: "камень алмаз драгоценность кольцо",
  Лёд: "холод мороз",
  Клинки: "оружие мечи кинжал",
  Травы: "трава лист растение",
  Дух: "призрак",
};
export function SymbolIcon({
  value,
  fallback = null,
}: {
  value?: string;
  fallback?: ReactNode;
}) {
  if (!value) return <>{fallback}</>;
  const item = index.get(value);
  if (!item) return <span className="customSymbol">{value}</span>;
  return (
    <item.Icon
      className="itemSymbol"
      aria-label={item.label}
      strokeWidth={1.6}
    />
  );
}
export function IconPicker({
  value,
  choose,
}: {
  value: string;
  choose: (s: string) => void;
}) {
  const [open, toggle] = useState(false),
    [group, filter] = useState("Все"),
    [query, search] = useState("");
  const normalize = (s: string) => s.toLowerCase().replaceAll("ё", "е");
  const selected = index.get(value);
  const visible = icons.filter(
    (i) =>
      (group === "Все" || group === i.group) &&
      normalize([i.label, i.group, keywords[i.label], i.id].join(" ")).includes(
        normalize(query.trim()),
      ),
  );
  return (
    <div className="iconPicker">
      <div className="iconTools">
        <button
          className="chooseSymbol"
          aria-label="Выбрать иконку"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <SymbolIcon value={value} fallback={<ImagePlus />} />
          {selected?.label ?? (value ? "Свой символ" : "Выбрать иконку")}
        </button>
        {value && (
          <button aria-label="Убрать иконку" onClick={() => choose("")}>
            <X />
          </button>
        )}
      </div>
      {open && (
        <div className="iconPanel">
          <input
            type="search"
            autoComplete="off"
            placeholder="Поиск иконок"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              filter("Все");
            }}
          />
          <div className="iconGroups">
            {categories.map((c) => (
              <button
                key={c}
                aria-pressed={group === c}
                onClick={() => filter(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="iconGrid">
            {visible.map(({ Icon, label, id }) => (
              <button
                key={id}
                title={label}
                aria-label={label}
                aria-pressed={value === id}
                onClick={() => {
                  choose(id);
                  toggle(false);
                }}
              >
                <Icon strokeWidth={1.6} />
              </button>
            ))}
          </div>
          {!visible.length && <p>Иконок не найдено</p>}
          <input
            placeholder="Свой символ"
            value={selected ? "" : value}
            onChange={(e) => choose(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
