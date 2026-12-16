import { Coins } from "lucide-react";
import { edit } from "./db";
import type { Hero } from "./model";
import { N } from "./ui";

const coins = [
  ["copper", "Медные"],
  ["silver", "Серебряные"],
  ["gold", "Золотые"],
] as const;
export function Wallet({ h }: { h: Hero }) {
  const { wallet } = h;
  return (
    <div className="wallet" role="group" aria-label="Кошелёк">
      <strong>Кошелёк</strong>
      <div className="coinFields">
        {coins.map(([key, label]) => (
          <label key={key} className={key}>
            <span>
              <Coins aria-hidden="true" />
              {label}
            </span>
            <N
              label={label + " монеты"}
              v={wallet[key]}
              set={(n) =>
                void edit(
                  label + " монеты · " + wallet[key] + " → " + n,
                  (x) => {
                    x.wallet[key] = n;
                  },
                )
              }
            />
          </label>
        ))}
      </div>
    </div>
  );
}
