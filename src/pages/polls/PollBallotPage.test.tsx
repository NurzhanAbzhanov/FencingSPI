import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ loadPollBallot: vi.fn(), savePollBallot: vi.fn(), deletePollVote: vi.fn() }));
vi.mock("../../lib/pollRepository", () => ({ ...mocks }));

import PollBallotPage from "./PollBallotPage";

const user = { id: "user-1", name: "Coach One", role: "coach" as const, canVote: true };
const period = { id: "period-1", label: "November", seasonSlug: "2025-26", status: "open" as const, opensAt: null, closesAt: null, effectivelyOpen: true };

describe("PollBallotPage", () => {
    it("requires confirmation before deleting a submitted Overall ballot", async () => {
        HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
        HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
        mocks.loadPollBallot.mockResolvedValue({ definitionId: "men_team_overall", submittedVoteId: "vote-1", period,
            category: { label: "Men's Team Overall", weapon: "Team", scope: "Overall", rankLimit: 15 },
            candidates: [], rankings: [1], submitted: true, prerequisite: "ready", lockedTeamIds: [] });
        mocks.deletePollVote.mockResolvedValue(undefined);
        render(<PollBallotPage slug="men_team_overall" user={user} />);
        const event = userEvent.setup();
        const trigger = await screen.findByRole("button", { name: "Delete ballot" });
        await event.click(trigger);
        expect(screen.getByRole("dialog", { name: "Delete submitted ballot?" })).toHaveTextContent("linked Division III ballot");
        await event.click(screen.getByRole("button", { name: "Cancel" }));
        expect(mocks.deletePollVote).not.toHaveBeenCalled();
        await event.click(trigger);
        await event.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete ballot" }));
        expect(mocks.deletePollVote).toHaveBeenCalledWith("vote-1");
    });

    it("blocks Team Division III until the overall ballot is submitted", async () => {
        mocks.loadPollBallot.mockResolvedValue({ definitionId: "d3", period, category: { slug: "men_team_diii", label: "Men's Team Division III", gender: "Men", weapon: "Team", scope: "DIII", rankLimit: 8, hidden: false }, candidates: [], rankings: [], submitted: false, prerequisite: "overall-required", lockedTeamIds: [] });
        render(<PollBallotPage slug="men_team_diii" user={user} />);
        expect(await screen.findByText("Complete overall ballot first")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /go to men's team overall/i })).toHaveAttribute("href", "#/polls/vote/men_team_overall");
    });

    it("uses only last season SPI and rank for October, with missing historical data last", async () => {
        mocks.loadPollBallot.mockResolvedValue({ definitionId: "definition-1", period: { ...period, label: "October (Preseason)" },
            category: { slug: "men_squad_epee_overall", label: "Men's Epee Overall", gender: "Men", weapon: "Epee", scope: "Overall", rankLimit: 15, hidden: false },
            candidates: [
                { programId: "p1", teamId: 1, teamName: "Alpha", logoUrl: null, division: 1, conference: "", region: "", currentSpi: 100, previousSpi: 95, spiRank: 1, powerRating: 90 },
                { programId: "p2", teamId: 2, teamName: "Beta", logoUrl: null, division: 1, conference: "", region: "", currentSpi: 90, previousSpi: 105, spiRank: 2, powerRating: 80 },
                { programId: "p3", teamId: 3, teamName: "Gamma", logoUrl: null, division: 1, conference: "", region: "", currentSpi: null, previousSpi: null, spiRank: null, powerRating: null },
            ],
            rankings: [], submitted: false, prerequisite: "ready", lockedTeamIds: [] });
        render(<PollBallotPage slug="men_squad_epee_overall" user={user} />);
        expect(await screen.findByRole("cell", { name: "95.0000" })).toHaveClass("previous-spi-cell");
        expect(screen.getByRole("columnheader", { name: "Last Season Rank" })).toBeInTheDocument();
        expect(screen.queryByRole("columnheader", { name: /CURRENT SPI/ })).not.toBeInTheDocument();
        const rows = screen.getAllByRole("row");
        expect(within(rows[1]).getByRole("cell", { name: "#1" })).toBeInTheDocument();
        expect(rows[1]).toHaveTextContent("Beta");
        expect(rows[1]).toHaveTextContent("105.0000");
        expect(within(rows[2]).getByRole("cell", { name: "#2" })).toBeInTheDocument();
        expect(rows[2]).toHaveTextContent("Alpha");
        expect(rows[3]).toHaveTextContent("Gamma");
        expect(screen.getByText("Preseason · Previous season SPI")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Rank Alpha at position 1" })).toBeEnabled();
    });

    it.each([false, true])("quick-ranks and confirms a ballot (previously submitted: %s)", async (submitted) => {
        const category = { slug: "men_squad_epee_overall", label: "Men's Epee Overall", gender: "Men", weapon: "Epee", scope: "Overall", rankLimit: 2, hidden: false } as const;
        const candidates = [
            { programId: "p1", teamId: 1, teamName: "Alpha", logoUrl: null, division: 1, conference: "ACC", region: "East", currentSpi: 100, previousSpi: 95, spiRank: 1, powerRating: 90 },
            { programId: "p2", teamId: 2, teamName: "Beta", logoUrl: null, division: 3, conference: "CCFC", region: "West", currentSpi: 90, previousSpi: null, spiRank: 2, powerRating: 80 },
        ];
        mocks.loadPollBallot.mockResolvedValue({ definitionId: "definition-1", period, category, candidates, rankings: submitted ? [2, 1] : [], submitted, prerequisite: "ready", lockedTeamIds: [] });
        mocks.savePollBallot.mockResolvedValue("ballot-1");
        const event = userEvent.setup();
        render(<PollBallotPage slug="men_squad_epee_overall" user={user} />);

        expect(await screen.findByRole("columnheader", { name: "SPI Rank" })).toBeInTheDocument();
        expect(screen.getByRole("cell", { name: "#1" })).toHaveClass("spi-rank-cell");
        expect(screen.getByRole("cell", { name: "100.0000" })).toHaveClass("current-spi-cell");
        expect(screen.getByRole("cell", { name: "95.0000" })).toHaveClass("previous-spi-cell");
        expect(screen.getByRole("cell", { name: "90" })).toHaveClass("power-rating-cell");
        expect(screen.queryByRole("cell", { name: "90.0" })).not.toBeInTheDocument();

        if (submitted) await event.click(screen.getByRole("button", { name: "Clear editable" }));
        await event.click(await screen.findByRole("button", { name: "Rank Alpha at position 1" }));
        await event.click(screen.getByRole("button", { name: "Rank Beta at position 2" }));
        await event.click(screen.getByRole("button", { name: "Review ballot" }));
        expect(screen.getByRole("dialog")).toHaveTextContent("Alpha");
        await event.click(screen.getByRole("button", { name: submitted ? "Confirm and update" : "Confirm and submit" }));
        expect(mocks.savePollBallot).toHaveBeenCalledWith({ definitionId: "definition-1", periodId: "period-1", teamIds: [1, 2], submit: true });
    });

    it("does not offer editing when voting has ended", async () => {
        mocks.loadPollBallot.mockResolvedValue({ definitionId: "definition-1", period: { ...period, effectivelyOpen: false },
            category: { label: "Men's Epee Overall", rankLimit: 15 }, candidates: [], rankings: [1], submitted: true,
            prerequisite: "ready", lockedTeamIds: [] });
        render(<PollBallotPage slug="men_squad_epee_overall" user={user} />);
        expect(await screen.findByText("This poll is not open for voting.")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Review ballot" })).not.toBeInTheDocument();
    });
});
