# Release Workflow

For every completed update:

1. Run the test suite and production build.
2. Commit and push the source changes to GitHub, incorporating remote changes without overwriting them.
3. Deploy the same commit to the production Vercel project and verify it.
4. For WordPress updates, rebuild `artifacts/ncaa-fencing.zip` and increment the plugin version.
5. Report the commit, deployment status, and whether the WordPress ZIP still needs installing.

Do not report a deployment as complete when authentication or deployment verification is blocked.

## WordPress 1.7.6 Submitted Ballot Actions

- Give submitted ballots a distinct Edit button and a confirmed Delete ballot action.
- Allow panelists to delete only their own submitted ballots while voting is open. Removing an Overall ballot also removes its dependent Division III ballot, as disclosed in the confirmation.
- Apply the ballot deletion migration before releasing the web and WordPress bundles.

## WordPress 1.7.5 Open Poll Revisions

- Panelists can revise and resubmit their own complete ballots before voting closes.
- An Overall revision returns its linked Division III ballot to draft only if the existing ranking no longer follows the required order. Other valid choices are retained for review.
- Closed polls and published results stay unchanged. Deploy the vote-revision database migration alongside the web and WordPress updates.

## WordPress 1.7.4 Standings Headings

- Keep Rank as a plain heading; SPI remains the control for sorting by performance.
- Keep all column headings on one line and allow embedded column widths to accommodate their labels. Narrow screens can scroll the table without overlapping headings.

## WordPress 1.7.3 Standings Sorting

- Make every SPI data column sortable, including current and historical poll columns. Results remains a View action.
- Add visible sort controls and accessible direction indicators. Poll places sort numerically, with unranked schools last in both directions.
- Correct Rank sorting to start at first place and toggle to last place, including preseason poll ranks. Displayed ranks remain independent of other column sorting.
- Preserve filters and sorting across season changes and keep CSV downloads in the selected order.

## WordPress 1.7.2 Standings Coverage Display

- Remove the Results counted column and give school names, conferences, and regions more room in the embedded table.
- Show provisional notices and SPI labels only when the displayed selection has excluded results, not from a stale provisional flag.
- Preserve SPI calculations, coverage tracking, and detailed coverage fields in CSV downloads.

## WordPress 1.7.0 Calendar

- Add public Calendar navigation and an independent calendar route that does not depend on standings availability.
- Add Admin Calendar uploads, private previews/drafts, timestamped immutable version history, explicit publishing, and restoration by republishing a saved version.
- Initial public version is the supplied index--2-.html, stored unchanged (23,757 bytes; MD5 5fe7bc3ae86d6c99dad2f565421b2e5f).
- Uploads use the supplied calendar HTML format: literal const E event array, nine text fields per event, at most 1 MiB, 1,000 events, and 24 months. Event dates, styling, and text can be updated without a deployment. Custom JavaScript is not executed.
- parse5 strips unsafe markup; Acorn extracts literal event data; a trusted renderer preserves calendar/list/filter/dialog behavior. Opaque iframe origin and nonce-only CSP protect the surrounding app and block untrusted code, navigation handlers, forms, API calls, and nested frames.
- Use actual local date for completed/upcoming display. No edits to stored source or SPI/match/poll data.
- Apply the plugin update once to expose the new page and controls in WordPress. Subsequent calendar publication changes come from Supabase; no new plugin ZIP is needed for those content updates.

## WordPress 1.7.1 Bout-Count Exceptions

- Keep nine bouts per weapon as the default entry rule. An unchecked-by-default "Allow fewer than 9 bouts per weapon" checkbox permits shorter matches without changing their actual scores.
- Continue requiring whole-number scores from 0 to 9, no more than nine total bouts per weapon, and at least one bout across the match. Enter 0-0 for unfenced weapons rather than leaving required fields blank.
- Reset exception mode after a successful save, Clear match, or Cancel editing. Enable it automatically when editing an existing short match; failed saves preserve it for retry.
- Display actual counts in exception mode rather than misleading "bouts remaining" prompts.
- Squad ties remain excluded from SPI; no half-credit or calculation changes. Regression checks cover 2-2 versus 0-0 handling in both TypeScript and the live database using rollback-only fixtures.

## 2026-10-21 Committee Ballot Visibility

- Active committee voters can view other members' submitted ballots while voting is open as well as after closing.
- Other voters' drafts remain private; anonymous and noncommittee accounts cannot read individual ballots.
- Submitted ballot locking and admin-only reset/delete rules are unchanged.
- Database-only change: existing WordPress installations need no replacement ZIP.

## 2026-11-15 Penn State Naming

- Standardize the women's school name to Penn State, matching the men's program and yielding one host choice.
- Preserve both school records and all program IDs, matches, ratings, and ballots; no calculation changes.
- Existing PR import alias still accepts Pennsylvania State University for both genders.
- Database-only change: refresh the page; no replacement WordPress ZIP is required.

## WordPress 1.6.2

- Add a sortable W-L column and matching CSV field to Team and Squad SPI standings, using matches from the selected season and gender.
- Count dual-meet totals for Team and weapon scores for Squad. Include all recorded match results, independent of SPI power-rating eligibility.
- Show ties as W-L-T when present, skip unfenced 0-0 pairings, and leave missing historical match records unavailable rather than inventing a 0-0 record.
- Keep SPI ranks stable when sorting by W-L or other columns. No PR or SPI calculation changes.

## WordPress 1.6.3

- Allow fully rated one- and two-fencer squads, averaging available fencers. Larger squads still average only the top three.
- Apply a minimum adjusted PR of 20 to known squad and Team ratings after gender-specific rounding. Team raw PR still averages the three raw squad PRs.
- Missing ratings, missing squads, and unassigned-weapon blockers remain unavailable; do not substitute 20 for unknown data.
- Enforce the minimum of 20 on manual overrides in the UI, client API, and database. Individual fencer input ratings are not subject to this output minimum.
- Recalculate 2026-27 PR/SPI in place using stored rosters, preserving roster rows, matches, overrides, published polls, and all historical seasons.
- Use a shared private database calculation helper for future uploads and recalculation without replacing stored roster rows.

## WordPress 1.6.1

- Missing roster cells no longer reject the entire upload. Valid programs continue calculating; upload issues identify the affected file and row.
- Missing schools are skipped. Missing/invalid weapons retain an incomplete-program marker, withholding calculated PRs for that program until corrected. Invalid ratings stay unknown and exclude the affected squad.
- Files with no assignable rows do not replace existing gender rosters. Missing required columns and unreadable files still stop validation before writes.
- Manual overrides and historical SPI formulas remain unchanged. Both sides must have an available PR for a match result to contribute to SPI.

## WordPress 1.5.2

- Fix local DIII logos in coaches poll views when embedded in WordPress.
- Allow a changed school/logo URL to load after a previous image failure.
- Export the selected results tab with poll/download metadata and separate category tables, repeated column headers, and blank separators.
- Add UTF-8 BOM to CSV downloads for Excel compatibility.

## WordPress 1.5.3

- Publish October 2026-27 from submitted votes through the existing public publication store, with frozen points, tie-aware ranks, and first-place counts.
- Repair the admin Publish action to use the deployed votes schema rather than retired ballot tables.
- Make 2026-27 active and the default website season.
- Show current-season schools and their latest published poll ranks before SPI is calculated. Uncalculated SPI and unranked schools stay blank in exports.
- Do not create or carry forward any current-season SPI or PR records.

## WordPress 1.5.4

- Published ranking cutoffs: Team Overall 15, Squad Overall 12, and Division III Team/Squad 8.
- Apply cutoffs consistently to poll results, CSV exports, and published poll ranks on the SPI standings page.
- Preserve all teams tied at the cutoff rank. Preserve original ballots, point calculations, and complete stored snapshots.
- Ballot sizes, individual ballot inspection, and unpublished live results are unchanged.

## WordPress 1.5.5

- Add Publish results to closed polls in Manage Polls, with confirmation, progress, and server error feedback.
- Use the existing administrator-only publication function and refresh the displayed status after success.
- Distinguish Draft, Open, Closed, and Published rather than collapsing all inactive polls to Closed.
- Add a Public results link for published polls and prevent accidental reopen, rescheduling, or deletion through this page.
- Exclude published polls from automatic opening.

## WordPress 1.5.6

- Display top 15 Team Overall and Squad Overall ranks, and top 10 DIII Team ranks, preserving cutoff ties.
- Require ten schools on future DIII Team ballots in the UI and server validation; award ten through one points when publishing them.
- Preserve October's existing eight-school DIII ballots and published points. Individual ballot tables use their original lengths.
- Order results and exports: Team Overall Men/Women, Team DIII Men/Women, Epee Men/Women, Foil Men/Women, Sabre Men/Women.
- Existing hidden DIII squad ballot rules and their publication cutoffs are unchanged.

## WordPress 1.6.0

- Accept blank fencer PRs as unknown. Exclude squads with missing ratings or fewer than three fencers, and require three complete raw squad PRs for calculated Team PR.
- Keep matches stored while ratings are unavailable. Calculate partial-season SPI only for pairings with both own and opponent PRs, with included/excluded result coverage and provisional labels.
- Refresh SPI when roster ratings, matches or explicit manual overrides change. Unknown PR/SPI values remain blank rather than zero, including poll reference data and exports.
- Preserve legacy historical calculations and imported-season protections; no supplied roster is imported automatically.
- Validate every selected upload before replacing either gender's data.

## WordPress 1.5.1

- Resolve the current poll to its real ID before loading both aggregate and individual ballots.
- Display individual-ballot loading errors instead of silently hiding the feature.
- Include the existing participation, password management, signup, feedback, and ballot security updates in the versioned source snapshot.
- Keep database privacy rules intact: administrators can inspect ballots; committee access to other members' ballots opens after the poll closes.
