import {it,expect} from 'vitest';
import {calculateSPI} from './spi';
import type {MatchRow,SquadPowerRating} from '../types/types';

it('excludes 2-2 squad ties just like unfenced 0-0 squads, without excluding other weapons or Team',()=>{
    const match:MatchRow={id:1,timestamp:'2026-12-10T12:00:00Z',date:'2026-12-10',gender:'Men',
        leftTeamId:1,rightTeamId:2,leftEpee:2,rightEpee:2,leftFoil:6,rightFoil:3,leftSabre:6,rightSabre:3,host:'Test'};
    const ratings:SquadPowerRating[]=[1,2].flatMap(teamId=>(['Team','Epee','Foil','Sabre'] as const).map(weapon=>({
        teamId,gender:'Men',weapon,rawPowerRating:60,adjustedPowerRating:60,
    })));
    const results=calculateSPI([match],ratings);
    expect(results).toEqual(calculateSPI([{...match,leftEpee:0,rightEpee:0}],ratings));
    const epee=results.find(row=>row.teamId===1 && row.weapon==='Epee')!;
    expect(epee.spi).toBe(epee.prc);
    expect(results.find(row=>row.teamId===1 && row.weapon==='Foil')!.spi).toBeGreaterThan(epee.prc);
});
