import { create } from "zustand";
import { useState } from "react";
import { Modal } from "./ui";

type Request = {
  title: string;
  message: string;
  action: string;
  danger?: boolean;
  field?: { initial: string; taken: string[]; removable: boolean };
  resolve: (result: string | null) => void;
};
const useRequest = create<{ current?: Request }>(() => ({}));
function request(options: Omit<Request, "resolve">) {
  return new Promise<string | null>((resolve) =>
    useRequest.setState({ current: { ...options, resolve } }),
  );
}
export async function approve(
  title: string,
  message: string,
  action: string,
  danger = false,
) {
  return (await request({ title, message, action, danger })) !== null;
}
export function askName(
  title: string,
  message: string,
  initial = "",
  taken: string[] = [],
  removable = false,
) {
  return request({
    title,
    message,
    field: { initial, taken, removable },
    action: initial ? "Сохранить" : "Добавить",
  });
}
export function Requests() {
  const { current } = useRequest();
  return current ? <RequestForm item={current} /> : null;
}
function RequestForm({ item }: { item: Request }) {
  const { field, message, title, action, danger } = item;
  const [value, setValue] = useState(field?.initial ?? "");
  const [deleting, remove] = useState(false);
  const name = value.trim();
  const duplicate = field?.taken.some(
    (v) => v.trim().toLowerCase() === name.toLowerCase(),
  );
  const invalid = !!field && !deleting && (!name || duplicate);
  function finish(result: string | null) {
    useRequest.setState({ current: undefined });
    item.resolve(result);
  }
  return (
    <Modal
      title={deleting ? "Удалить категорию?" : title}
      close={() => finish(null)}
    >
      <form
        className="requestForm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) finish(deleting ? "" : name);
        }}
      >
        {deleting ? (
          <p>
            Записи из категории «{field?.initial}» сохранятся без категории.
          </p>
        ) : field ? (
          <>
            <label>
              {message}
              <input
                data-initial-focus
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoComplete="off"
                aria-invalid={duplicate}
              />
            </label>
            {duplicate && <p role="alert">Это название уже занято.</p>}
          </>
        ) : (
          <p>{message}</p>
        )}
        <footer>
          {field?.removable && !deleting && (
            <button type="button" onClick={() => remove(true)}>
              Удалить категорию
            </button>
          )}
          <button
            type="button"
            onClick={() => (deleting ? remove(false) : finish(null))}
          >
            Отмена
          </button>
          <button
            type="submit"
            className={danger || deleting ? "danger" : "primary"}
            disabled={invalid}
          >
            {deleting ? "Удалить" : action}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
