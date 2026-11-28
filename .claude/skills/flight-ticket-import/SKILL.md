---
name: "flight-ticket-import"
description: "Use when Ondřej drops flight ticket/booking screenshots or confirmations and wants them added to his calendar and/or myFlightradar24 — creates a Proton-Calendar-ready .ics and logs each flight on my.flightradar24.com via the built-in browser."
---

# Flight ticket import

Turn booking confirmations (screenshots, PDFs, emails) into:
1. a `.ics` file for import into Proton Calendar, and
2. entries in the user's myFlightradar24 logbook (profile `bremondr`).

## Step 1 – Extract flight data
For every flight segment, read: airline, flight number, date, departure/arrival airport + terminal, local departure/arrival times, booking reference (if shown), passenger, seat, bags, aircraft, class, bag-drop / check-in deadlines.

Then **ask the user for the reason for travel** (Leisure / Business / Crew / Other) unless it is clearly stated — use AskUserQuestion, one question covering all segments (allow different answers per segment if trips differ). Also ask for the seat if they want it logged and it's not on the ticket — but don't block on it.

## Step 2 – Build the .ics
- One `VEVENT` per flight. Convert local times to **UTC** (`...Z`) using each airport's own timezone (check DST for the date). Don't add VTIMEZONE blocks.
- `SUMMARY:✈ Flight <NO> <City> → <City>`
- `LOCATION:` departure airport name (IATA)\, terminal
- `DESCRIPTION:` airline, flight no., booking ref, passenger, local dep/arr times, duration, aircraft, class, seat, bags, bag-drop and check-in-close times; for connections note the onward flight and transfer time (flag tight transfers <60 min).
- Alarms on the first segment of each journey: `-P1D` (check boarding pass) and `-PT3H` (leave for the airport).
- Add a check-in reminder event: the opening time the airline states on the ticket; otherwise the airline's usual rule (easyJet: 30 days before, all-day event; KLM/Air France: 30 h before; Lufthansa/Swiss: 23 h; most others: 24 h — tell the user if you assumed).
- Escape commas as `\,` and newlines as `\n`. Use stable UIDs like `<BOOKINGREF>-<FLIGHTNO>-<YYYYMMDD>@<airline>`.
- File name: `<FLIGHTNOS>_<From>-<To>.ics` in outputs; share with present_files. Tell the user: Proton Calendar → Settings → Import.

## Step 3 – Log on myFlightradar24
Use the built-in browser (`mcp__Claude_Browser__*`; load all with one ToolSearch query `mcp__Claude_Browser__`).

1. Open `https://my.flightradar24.com/bremondr/flights` and read the list with get_page_text. **Skip any flight already logged** (same date + flight number) and tell the user.
2. If not logged in, check the pane with tabs_context, ask the user to open it (Ctrl+Shift+B) and sign in themselves. Never enter credentials.
3. For each flight: go to `https://my.flightradar24.com/add-flight`, type the date (`YYYY-MM-DD`, press Escape to close the datepicker) and flight number, click the arrow/continue link.
4. **Flight info step: if the site autofills from the flight number, leave everything as autofilled** — do not overwrite times, aircraft or duration even if they differ from the ticket. Only fill fields the site left empty (e.g. airports/times when no match was found). Click NEXT.
5. Ticket info step: click the class (usually Economy), the seat type + seat number if known, and the reason the user gave. Click SAVE.
6. Finally re-read `/bremondr/flights` to confirm every flight appears; report briefly.

Notes: the ticket-info radio buttons sit roughly under labels (take a screenshot to locate them). The site may write to the clipboard on save — mention it once if the browser tool warns about it.

## Output
End with one short summary: what's in the .ics (and any assumptions like check-in time), and which flights were logged or skipped.

