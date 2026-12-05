import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import MyProgress from "./MyProgress";
import { interviewAPI } from "../api/client";

jest.mock("../api/client", () => ({
  interviewAPI: { getProgress: jest.fn() },
}));

test("loads persisted progress and renders the skill reliability breakdown", async () => {
  interviewAPI.getProgress.mockResolvedValue({
    data: {
      total_sessions: 1,
      total_answers: 2,
      confidence_index_v2: { confidence_index_v2: 7.2, breakdown: {} },
      speech_structure: {},
      recruiter_match: {},
      skill_gap: {},
      personality: {},
      learning_curve: {},
      stress_detection: {},
      weekly_roadmap: [],
      temporal_analysis: [],
      industry_score: {},
      skill_reliability_score: {
        srs: 7.4,
        label: "Reliable",
        breakdown: {
          technical_knowledge: 8,
          reasoning: 7,
          communication: 7.5,
          adaptability: 6,
          consistency: 8.5,
          recovery: 7,
        },
      },
    },
  });

  render(<MemoryRouter><MyProgress /></MemoryRouter>);

  await waitFor(() => expect(interviewAPI.getProgress).toHaveBeenCalledWith("Software Engineer"));
  expect(await screen.findByText("Technical Knowledge")).toBeInTheDocument();
  expect(screen.getByText("Consistency")).toBeInTheDocument();
  expect(screen.getByText("7.4/10")).toBeInTheDocument();
});