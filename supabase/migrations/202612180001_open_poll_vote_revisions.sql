begin;

-- Keep the deployed validator's ownership, schedule and ranking checks.
do $$
declare
    definition text := pg_get_functiondef('public.enforce_committee_vote()'::regprocedure);
    old_lock text := $lock$if old.status = 'submitted' then raise exception 'Submitted ballots are locked. Ask an administrator to reset it.'; end if;$lock$;
    timestamp_line text := 'new.updated_at := now();';
begin
    if strpos(definition, old_lock) = 0 or strpos(definition, timestamp_line) = 0 then
        raise exception 'Unexpected vote validator definition';
    end if;
    definition := replace(definition, old_lock, '');
    execute replace(definition, timestamp_line, $guard$
    if tg_op = 'UPDATE' and old.status = 'submitted' and new.status = 'draft' then
        -- Only a DIII ballot superseded by a changed Overall prefix returns to draft.
        if not (is_d3 and exists (
            select 1 from unnest(prefix) with ordinality required(team_id, position)
            where old.rankings -> (position::integer - 1) is distinct from to_jsonb(team_id)
        )) then
            raise exception 'Resubmit the complete ballot to update your vote.';
        end if;
    end if;
    new.updated_at := now();$guard$);
end;
$$;

create function public.refresh_dependent_diii_vote()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    prefix jsonb;
begin
    if auth.uid() is distinct from new.voter_id then return new; end if;

    select coalesce(jsonb_agg(eligible.team_id order by eligible.position), '[]'::jsonb)
    into prefix
    from (
        select ranked.value::bigint as team_id, ranked.position
        from jsonb_array_elements_text(new.rankings) with ordinality ranked(value, position)
        join public.programs p on p.legacy_team_id = ranked.value::bigint
        join public.program_seasons ps on ps.program_id = p.id and ps.division = 3
        join public.poll_periods period on period.season_id = ps.season_id and period.id::text = new.poll_id
        order by ranked.position
        limit 10
    ) eligible;

    update public.votes d3
    set status = 'draft', rankings = prefix || (
        select coalesce(jsonb_agg(remaining.team_id order by remaining.position), '[]'::jsonb)
        from (
            select ranked.team_id, ranked.position
            from jsonb_array_elements(d3.rankings) with ordinality ranked(team_id, position)
            where not prefix @> jsonb_build_array(ranked.team_id)
            order by ranked.position
            limit (10 - jsonb_array_length(prefix))
        ) remaining
    )
    where d3.poll_id = new.poll_id
      and d3.voter_id = new.voter_id
      and d3.category = replace(new.category, '_overall', '_diii')
      and exists (
          select 1 from jsonb_array_elements(prefix) with ordinality required(team_id, position)
          where d3.rankings -> (required.position::integer - 1) is distinct from required.team_id
      );
    return new;
end;
$$;

revoke all on function public.refresh_dependent_diii_vote() from public, anon, authenticated;
create trigger refresh_dependent_diii_vote
after update of rankings on public.votes for each row
when (old.status = 'submitted' and new.status = 'submitted'
    and new.category in ('men_team_overall', 'women_team_overall')
    and old.rankings is distinct from new.rankings)
execute function public.refresh_dependent_diii_vote();

commit;
