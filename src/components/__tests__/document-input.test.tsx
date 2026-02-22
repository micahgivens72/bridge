import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DocumentInput } from "../document-input";

describe("DocumentInput", () => {
  it("renders drop zone in default state", () => {
    render(<DocumentInput onDocumentLoaded={vi.fn()} />);

    expect(
      screen.getByText(/Drop a file here/i)
    ).toBeInTheDocument();
    expect(screen.getByText(".pdf")).toBeInTheDocument();
    expect(screen.getByText(".docx")).toBeInTheDocument();
  });

  it("shows paste text option", () => {
    render(<DocumentInput onDocumentLoaded={vi.fn()} />);

    expect(
      screen.getByText("Paste text directly")
    ).toBeInTheDocument();
  });

  it("switches to paste mode when paste link is clicked", async () => {
    const user = userEvent.setup();
    render(<DocumentInput onDocumentLoaded={vi.fn()} />);

    await user.click(screen.getByText("Paste text directly"));

    expect(
      screen.getByPlaceholderText("Paste the document text here...")
    ).toBeInTheDocument();
  });

  it("shows back button in paste mode", async () => {
    const user = userEvent.setup();
    render(<DocumentInput onDocumentLoaded={vi.fn()} />);

    await user.click(screen.getByText("Paste text directly"));

    expect(screen.getByText("← back")).toBeInTheDocument();
  });

  it("returns to drop zone when back is clicked", async () => {
    const user = userEvent.setup();
    render(<DocumentInput onDocumentLoaded={vi.fn()} />);

    await user.click(screen.getByText("Paste text directly"));
    await user.click(screen.getByText("← back"));

    expect(
      screen.getByText(/Drop a file here/i)
    ).toBeInTheDocument();
  });

  it("disables load button when paste text is too short", async () => {
    const user = userEvent.setup();
    render(<DocumentInput onDocumentLoaded={vi.fn()} />);

    await user.click(screen.getByText("Paste text directly"));

    const loadButton = screen.getByText("Load document");
    expect(loadButton).toBeDisabled();
  });
});
