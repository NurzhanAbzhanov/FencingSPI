begin;

-- The votes DELETE policy remains admin-only. Panelists use the scoped RPC.
do $$
declare
    definition text := pg_get_functiondef('public.enforce_committee_vote()'::regprocedure);
    admin_check text := $guard$if public.current_app_role() is distinct from 'admin' then raise exception 'Administrator access required'; end if;$guard$;
begin
    if strpos(definition, admin_check) = 0 then raise exception 'Unexpected vote validator definition'; end if;
    execute replace(definition, admin_check, $guard$
        if public.current_app_role() is distinct from 'admin'
            and not (auth.uid() is not null and old.voter_id = auth.uid()
                and public.is_active_poll_member() and public.vote_period_open(old.poll_id)) then
            raise exception 'Ballot removal is not allowed';
        end if;$guard$);
end;
$$;

create function public.delete_own_committee_vote(target_vote uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
    period_id uuid;
    removed public.votes%rowtype;
begin
    if auth.uid() is null or not public.is_active_poll_member() then
        raise exception 'Voting access required';
    end if;

    -- Serialize the deletion with submissions and poll closure/publication.
    select p.id into period_id from public.poll_periods p
    join public.votes v on v.poll_id = p.id::text
    where v.id = target_vote and v.voter_id = auth.uid() and v.status = 'submitted'
    for update of p;
    if not found then raise exception 'Submitted ballot not found'; end if;
    if not public.vote_period_open(period_id::text) then raise exception 'This poll is not open'; end if;

    delete from public.votes
    where id = target_vote and voter_id = auth.uid() and status = 'submitted'
    returning * into removed;
    if not found then raise exception 'Submitted ballot not found'; end if;

    if removed.category in ('men_team_overall', 'women_team_overall') then
        delete from public.votes where poll_id = removed.poll_id and voter_id = removed.voter_id
            and category = replace(removed.category, '_overall', '_diii');
    end if;
    insert into public.poll_admin_audit_log(actor_id, period_id, action, detail)
        values (auth.uid(), period_id, 'vote_deleted_by_voter',
            jsonb_build_object('vote_id', removed.id, 'category', removed.category));
end;
$$;

revoke all on function public.delete_own_committee_vote(uuid) from public, anon;
grant execute on function public.delete_own_committee_vote(uuid) to authenticated;

commit;
