import { type Hero, engine, change } from "./model";
import { groups } from "./system";

export const resourceHelp: Record<string, string> = {
  HP: "При нуле здоровья персонаж теряет сознание. Временное здоровье хранится отдельно от брони. При ручном вычитании урона сначала расходуются временные очки. Лечение восстанавливает только основное здоровье.",
  MP: "Мана расходуется на способности. Максимум задаётся в настройках ресурса, а стоимость — в каждой способности.",
  SAN: "При половине запаса возможна временная травма, при нуле — постоянная. При психическом уроне половина урона переносится на здоровье. Уточните округление у мастера и спишите урон вручную.",
  RES: "Запас раундов без усталости. Когда решимость опускается ниже нуля, её значение показывает штраф. Расход и восстановление зависят от настроек боя.",
  ARMOR:
    "Отдельный запас защиты. В правилах не задан порядок списания брони, поэтому её значение меняется вручную. Броня не заменяет временное здоровье.",
};
export function allocation(h: Hero) {
  return Object.entries(groups).map(([key, g]) => {
    const skills = [
      ...Object.keys(g),
      ...Object.keys(h.custom).filter((a) => h.custom[a].parent === key),
    ];
    const used = skills.reduce((sum, k) => sum + (h.base[k] ?? 0), 0);
    return { key, skills, remaining: h.base[key] - used };
  });
}
// Кнопки учитывают актуальный максимум внутри очереди сохранений.
export function adjustResource(h: Hero, key: string, delta: number) {
  const current = h.current[key];
  if (delta > 0) {
    const max = engine(h).get(key + "_MAX");
    if (current < max) h.current[key] = Math.min(current + delta, max);
    return;
  }
  if (key === "HP" && delta < 0 && (h.temp.HP ?? 0) > 0) {
    const absorbed = Math.min(h.temp.HP, -delta);
    h.temp.HP -= absorbed;
    delta += absorbed;
  }
  if (delta < 0) change(h, key, current + delta);
}
