# RoomCraft — Usability Evaluation Plan

This is the plan from the proposal ("ask classmates to place a chair, change its color, and reset the scene; note task success and confusion"), expanded so the app collects the numbers for you. **The results section is blank on purpose: fill it in with your real participants.**

## Goal

Find out whether first-time users can complete basic room-design tasks without instructions, and where they get confused.

## Participants

4–6 classmates who have not seen RoomCraft. Note anything relevant (for example, has used a design or game editor before) but no names are needed in the report.

## Procedure (about 5 minutes each)

1. Read this to the participant: *"This is a room design tool. I'm testing the tool, not you. Please think aloud, and I can't help during the tasks."*
2. Click **Usability test** in the top bar, type a participant ID (P1, P2, …), press **Start test**.
3. The app shows four tasks one at a time and records time, clicks and missteps (blocked moves + undo presses):
   1. Add a chair to the room.
   2. Move that chair to a different spot.
   3. Change the chair's color.
   4. Put the room back to how it looked at the start.
4. When finished, the participant rates overall ease from 1 (very hard) to 5 (very easy).
5. Ask afterwards: *What was confusing? What would you change? What did you like?* Write answers in the table below.

The observer writes down confusion points during the session (where the participant hesitated, clicked the wrong thing, or said "where is…"). Software cannot detect those.

## Collecting the data

Open **Usability test → CSV for your report → Copy CSV**, then paste into Excel or Google Sheets. The summary table in the panel already shows completion count, average time and average clicks per task. Results are stored in the browser you tested on, so run all sessions on one computer.

## Metrics

- **Task success:** completed vs. skipped.
- **Time on task** and **clicks** (fewer is better for simple tasks).
- **Missteps:** blocked moves and undo presses.
- **Ease rating:** 1–5.
- **Qualitative notes:** confusion points and suggestions.

## Observation notes (fill in)

| Participant | Where they hesitated or got confused | Quote or suggestion | Change we made |
| --- | --- | --- | --- |
| P1 | | | |
| P2 | | | |
| P3 | | | |
| P4 | | | |

## Report outline (1–2 pages)

1. **What we tested** and with whom (number of participants).
2. **Results:** the summary table (success, time, clicks, ease rating).
3. **What confused people** (top 2–3 issues from your notes).
4. **What we changed** after testing (be specific; this is the "test and refine" step from the proposal).
5. **HCI concepts applied** (direct manipulation, immediate feedback, error prevention, consistency, visibility, learnability: see the README for where each appears).
6. **Limitations** (small sample, classmates, desktop only).
