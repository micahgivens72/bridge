import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SectionCard } from "../section-card";

const mockSection = {
  id: "s1",
  title: "Background Context",
  questions: [
    {
      id: "q1",
      question_text: "What is the project timeline?",
      predraft_text: "The timeline appears to be Q1 2025.",
      predraft_confidence: 0.7,
      response_type: null as null,
      response_text: null as null,
      audio_file_url: null as null,
      contradictions: null as null,
    },
    {
      id: "q2",
      question_text: "Who approved the budget?",
      predraft_text: "The CFO likely approved it.",
      predraft_confidence: 0.4,
      response_type: null as null,
      response_text: null as null,
      audio_file_url: null as null,
      contradictions: null as null,
    },
  ],
};

describe("SectionCard", () => {
  describe("sender mode", () => {
    it("renders section title", () => {
      render(<SectionCard section={mockSection} mode="sender" />);
      expect(screen.getByText("Background Context")).toBeInTheDocument();
    });

    it("renders all questions", () => {
      render(<SectionCard section={mockSection} mode="sender" />);
      expect(
        screen.getByText("What is the project timeline?")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Who approved the budget?")
      ).toBeInTheDocument();
    });

    it("shows predraft with confidence", () => {
      render(<SectionCard section={mockSection} mode="sender" />);
      expect(
        screen.getByText("The timeline appears to be Q1 2025.")
      ).toBeInTheDocument();
      expect(screen.getByText(/70% confidence/)).toBeInTheDocument();
    });

    it("shows expert response when present", () => {
      const section = {
        ...mockSection,
        questions: [
          {
            ...mockSection.questions[0],
            response_type: "typed" as const,
            response_text: "The timeline is Q2 2025, not Q1.",
          },
        ],
      };
      render(<SectionCard section={section} mode="sender" />);
      expect(
        screen.getByText("The timeline is Q2 2025, not Q1.")
      ).toBeInTheDocument();
      expect(screen.getByText("Expert response")).toBeInTheDocument();
    });

    it("shows contradiction warnings", () => {
      const section = {
        ...mockSection,
        questions: [
          {
            ...mockSection.questions[0],
            response_type: "typed" as const,
            response_text: "Timeline is Q2.",
            contradictions: [
              {
                doc_excerpt: "Project starts Q1 2025",
                expert_says: "Timeline is Q2",
                explanation: "Expert disagrees with documented Q1 start.",
              },
            ],
          },
        ],
      };
      render(<SectionCard section={section} mode="sender" />);
      expect(screen.getByText("Contradiction detected")).toBeInTheDocument();
      expect(
        screen.getByText("Project starts Q1 2025")
      ).toBeInTheDocument();
    });
  });

  describe("expert mode", () => {
    it("shows confirm and edit buttons", () => {
      render(<SectionCard section={mockSection} mode="expert" />);
      const confirmButtons = screen.getAllByText("Confirm");
      const editButtons = screen.getAllByText("Edit");
      expect(confirmButtons.length).toBeGreaterThan(0);
      expect(editButtons.length).toBeGreaterThan(0);
    });

    it("calls onRespond when confirm is clicked", async () => {
      const user = userEvent.setup();
      const onRespond = vi.fn();
      render(
        <SectionCard
          section={mockSection}
          mode="expert"
          onRespond={onRespond}
        />
      );

      // Click first confirm button to enter confirm mode
      const confirmButtons = screen.getAllByText("Confirm");
      await user.click(confirmButtons[0]);

      // Click the "Confirm answer" button
      await user.click(screen.getByText("Confirm answer"));

      expect(onRespond).toHaveBeenCalledWith("q1", {
        responseType: "confirmed",
        responseText: "The timeline appears to be Q1 2025.",
        audioFileUrl: null,
      });
    });

    it("shows textarea when edit is clicked", async () => {
      const user = userEvent.setup();
      render(<SectionCard section={mockSection} mode="expert" />);

      const editButtons = screen.getAllByText("Edit");
      await user.click(editButtons[0]);

      expect(
        screen.getByPlaceholderText("Type your answer...")
      ).toBeInTheDocument();
    });
  });
});
