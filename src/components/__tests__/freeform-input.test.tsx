import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FreeformInput } from "../freeform-input";

describe("FreeformInput", () => {
  it("renders textarea with placeholder", () => {
    render(<FreeformInput value="" onChange={vi.fn()} />);

    expect(
      screen.getByPlaceholderText(/What are you confused about/i)
    ).toBeInTheDocument();
  });

  it("displays the current value", () => {
    render(
      <FreeformInput value="My confusion text" onChange={vi.fn()} />
    );

    expect(screen.getByDisplayValue("My confusion text")).toBeInTheDocument();
  });

  it("calls onChange when user types", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<FreeformInput value="" onChange={onChange} />);

    const textarea = screen.getByPlaceholderText(
      /What are you confused about/i
    );
    await user.type(textarea, "a");
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("renders the label", () => {
    render(<FreeformInput value="" onChange={vi.fn()} />);

    expect(
      screen.getByText("Describe your confusion")
    ).toBeInTheDocument();
  });
});
