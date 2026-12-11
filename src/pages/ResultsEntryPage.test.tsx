import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ResultsEntryPage from "./ResultsEntryPage";
import type { MatchSubmission } from '../types/types';

vi.mock("../lib/powerRatingOverrides", () => ({
    loadPowerRatingSeasons: vi.fn().mockResolvedValue(["2026-27", "2025-26", "2024-25"]),
}));

describe("match entry season selection", () => {
    it("loads database seasons and requests the selected season without saving a match", async () => {
        const change = vi.fn();
        const save = vi.fn();
        render(<ResultsEntryPage season="2025-26" onSeasonChange={change}
            teams={[]} submissions={[]} onSaveSubmission={save} onDeleteSubmission={vi.fn()} />);
        await screen.findByRole("option", { name: "2026-27" });
        expect(screen.getByRole("combobox", { name: "Season" })).toHaveValue("2025-26");
        fireEvent.change(screen.getByRole("combobox", { name: "Season" }), { target: { value: "2024-25" } });
        expect(change).toHaveBeenCalledWith("2024-25");
        expect(save).not.toHaveBeenCalled();
    });
});

const teams=[{id:1,name:'Left School',gender:'Men' as const},{id:2,name:'Right School',gender:'Men' as const}];
function mountEntry(submissions:MatchSubmission[]=[]) {
    const save=vi.fn().mockResolvedValue(undefined);
    render(<ResultsEntryPage season="2026-27" onSeasonChange={vi.fn()} teams={teams}
        submissions={submissions} onSaveSubmission={save} onDeleteSubmission={vi.fn()} />);
    return save;
}
function fillScores(epee:[number,number]=[6,3]) {
    fireEvent.click(screen.getByRole('radio',{name:'Men'}));
    fireEvent.change(screen.getByLabelText(/^Host/),{target:{value:'Left School'}});
    fireEvent.change(screen.getByLabelText(/^Date of competition/),{target:{value:'2026-12-10'}});
    fireEvent.change(screen.getByLabelText(/^Left team/),{target:{value:'1'}});
    fireEvent.change(screen.getByLabelText(/^Right team/),{target:{value:'2'}});
    for(const [weapon,left,right] of [['Sabre',6,3],['Foil',6,3],['Epee',...epee]] as const) {
        fireEvent.change(screen.getByLabelText(`${weapon}, left team bouts won`),{target:{value:String(left)}});
        fireEvent.change(screen.getByLabelText(`${weapon}, right team bouts won`),{target:{value:String(right)}});
    }
}
describe('bout-count exceptions',()=>{
    it('requires nine bouts by default and accepts the actual 2-2 score only with an explicit exception',async()=>{
        const save=mountEntry();fillScores([2,2]);
        const exception=screen.getByRole('checkbox',{name:'Allow fewer than 9 bouts per weapon'});
        expect(exception).not.toBeChecked();
        const submit=screen.getByRole('button',{name:'Submit result'});
        expect(submit).toBeDisabled();
        fireEvent.submit(submit.closest('form')!);
        expect(save).not.toHaveBeenCalled();
        expect(screen.getByText('Epee scores must total 9 bouts.')).toBeInTheDocument();
        fireEvent.click(exception);
        expect(submit).toBeEnabled();
        expect(screen.queryByText(/bouts remaining/)).not.toBeInTheDocument();
        fireEvent.click(submit);
        await waitFor(()=>expect(save).toHaveBeenCalledWith(expect.objectContaining({leftEpee:2,rightEpee:2,leftFoil:6,rightFoil:3})));
        await screen.findByText('Result saved.');
        expect(exception).not.toBeChecked();
    });
    it('reenables the normal rule when unchecked or cleared and still accepts normal matches',async()=>{
        const save=mountEntry();fillScores([2,2]);
        const exception=screen.getByRole('checkbox',{name:'Allow fewer than 9 bouts per weapon'});
        fireEvent.click(exception);expect(screen.getByRole('button',{name:'Submit result'})).toBeEnabled();
        fireEvent.click(exception);expect(screen.getByRole('button',{name:'Submit result'})).toBeDisabled();
        fireEvent.click(exception);fireEvent.click(screen.getByRole('button',{name:'Clear match'}));
        expect(exception).not.toBeChecked();
        fillScores();fireEvent.click(screen.getByRole('button',{name:'Submit result'}));
        await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
    });
    it('keeps score bounds and disallows an entirely unfenced match in exception mode',()=>{
        const save=mountEntry();fillScores([6,6]);
        fireEvent.click(screen.getByRole('checkbox',{name:'Allow fewer than 9 bouts per weapon'}));
        const submit=screen.getByRole('button',{name:'Submit result'});
        expect(submit).toBeDisabled();
        fireEvent.submit(submit.closest('form')!);
        expect(screen.getByText('Epee scores cannot exceed 9 bouts.')).toBeInTheDocument();
        for(const value of ['-1','1.5']) {
            fireEvent.change(screen.getByLabelText('Epee, left team bouts won'),{target:{value}});
            expect(submit).toBeDisabled();fireEvent.submit(submit.closest('form')!);
            expect(screen.getByText('Enter whole-number Epee scores from 0 to 9.')).toBeInTheDocument();
        }
        for(const weapon of ['Epee','Foil','Sabre']) for(const side of ['left','right']) fireEvent.change(screen.getByLabelText(`${weapon}, ${side} team bouts won`),{target:{value:'0'}});
        expect(submit).toBeDisabled();fireEvent.submit(submit.closest('form')!);
        expect(screen.getByText('Enter at least one fenced bout.')).toBeInTheDocument();
        expect(save).not.toHaveBeenCalled();
        fireEvent.change(screen.getByLabelText('Foil, left team bouts won'),{target:{value:'4'}});
        expect(submit).toBeEnabled();
    });
    it('recognizes a saved short match when editing and resets on cancellation',()=>{
        const raf=vi.spyOn(window,'requestAnimationFrame').mockReturnValue(0);
        mountEntry([{id:1,timestamp:'2026-12-10T12:00:00Z',date:'2026-12-10',gender:'Men',
            leftTeamId:1,rightTeamId:2,leftEpee:2,rightEpee:2,leftFoil:6,rightFoil:3,leftSabre:6,rightSabre:3,host:'Left School',email:''}]);
        fireEvent.click(screen.getByRole('button',{name:'Edit Left School versus Right School'}));
        expect(screen.getByRole('checkbox',{name:'Allow fewer than 9 bouts per weapon'})).toBeChecked();
        expect(screen.getByRole('button',{name:'Save changes'})).toBeEnabled();
        fireEvent.click(screen.getByRole('button',{name:'Cancel editing'}));
        expect(screen.getByRole('checkbox',{name:'Allow fewer than 9 bouts per weapon'})).not.toBeChecked();
        raf.mockRestore();
    });
});
