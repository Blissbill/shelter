// @vitest-environment jsdom
import { render, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import { N } from "./ui";
test("numeric input commits on blur", () => {
  const save = vi.fn();
  const input = render(<N label="Здоровье" v={12} set={save} />).getByLabelText(
    "Здоровье",
  );
  fireEvent.change(input, { target: { value: "4" } });
  fireEvent.blur(input);
  expect(save).toHaveBeenCalledWith(4);
});
