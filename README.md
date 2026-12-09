# Architect Flight School

A personal study app for the AWS Certified Solutions Architect – Professional exam (SAP-C03). Interview a customer, build an architecture, test it against a workload, and defend the result to an in-page OpenAI examiner. The field manual, practice exams, simulations, and review schedule also work offline.

## Open the app

Download the **classroom ZIP** from the [private release](https://github.com/EssenceSentry/architect-flight-school/releases/latest), extract the folder, and double-click **Start Flight School.command** on a Mac with Node.js 24 or newer. The launcher opens the classroom in your browser at [127.0.0.1:8743](http://127.0.0.1:8743). Keep the launcher running while you study.

On a new Mac, run `node server/classroom.mjs --connect` from the extracted folder and follow the one-time local enrollment link to store a dedicated OpenAI API key in Keychain. The Responses API needs write permission. On other platforms, provide the dedicated credential to the server via `FLIGHT_OPENAI_API_KEY` and run `node server/classroom.mjs`. Keep credentials out of browser code and version control.

For offline study, open **architect-flight-school.html** directly. Use **Logbook → Export log** and **Import log** to move progress between the offline file, the classroom, or another browser. AWS reference pages require internet access.

## Architecture studio

Start **Begin a client checkride**. Interview one of seven fictional service owners or read the written brief. Record the acceptance criteria, select three architecture decisions and predict the result. Submitting the memo runs a deterministic workload. Replay the animated topology, compare telemetry from two designs, then ask the OpenAI examiner to challenge your reasoning against the measurements.

The seven engines model queue scaling, tenant-aware retrieval, cross-account encrypted objects, edge caching, regional recovery, database change replication, and canary releases. Each has two contracts and 27 possible designs. Every replay exposes its assumptions, measured constraints, and AWS reading. All workload numbers are training inputs. No AWS resources are provisioned.

The in-page instructor uses the OpenAI Responses API with `gpt-5.4-mini`. It receives your message, relevant study excerpts, and applicable simulation evidence. Its feedback is advisory. The engines and answer keys determine the scores. The classroom requests `store: false`, keeps the API key server-side, and reserves a conservative cost estimate before each request against a local $90 UTC calendar-month allowance. The matching provider-side limit and key expiration are configured separately in OpenAI. The local ledger estimates usage for this classroom only.

## One-minute flights

Open **One-minute lesson path** from the flight deck. The 123 original lessons map to all 115 numbered SAP-C03 skills across 21 units. Each teaches one distinction and asks for two short decisions. Some lessons use tile sequencing or concept matching on the first flight and a different second question on the next flight. The field manual linked after each lesson provides deeper explanations and AWS references.

The clock starts when you choose a lesson. An attempt ends on the second answer or at 60 seconds, including time away and reloads. The untimed landing page retains submitted answers. An elapsed attempt gives no XP or completion credit. Review explanations there or ask the OpenAI instructor in the connected classroom.

Pick a daily target of one, three or five distinct lessons. A perfect attempt earns up to 15 XP and schedules reviews after 1, 3, 7, 14 and 30 days. A missed decision returns after ten minutes. Replaying the same lesson on the same day can improve its XP award. It counts toward the daily target once. Your streak follows local calendar days, and progress travels with your flight-log export.

## Control tower

**Incident dispatch** gives you a five-minute investigation budget. Across five service desks, 15 hidden faults can produce similar symptoms. Buy observations with simulated minutes, commit to a diagnosis, pick an intervention, and record your confidence. The post-incident review compares the possible fault signatures and shows whether the evidence uniquely identified the cause. The OpenAI instructor sees only the observations you opened until you file your report.

**Wiring bench** lets you edit four directed networks. Exercise SNS and SQS fanout, redundant Direct Connect sites, private ECR image pulls, and stateful inspection. Test reachability, isolation and mandatory checkpoints under component failure. Select a returned path and step through each hop. The scope and assumptions of each simplified topology appear on the board.

**Flight plan** creates a dated itinerary from your exam date, daily time budget and logbook. It balances the five domain weights and mixes readings, incident or topology labs, task drills, and due practice. Reserve a three-hour mock day if it fits. The planner surfaces activities that exceed the available time. Completed activities earn estimated minutes against today's budget, with a seven-day activity chart and up to 90 days of local planning history.

Prior flight logs import into this edition. Incident reports, graph configurations, calendar preferences and estimated daily activity are included in new exports.

## Study route

1. **Start diagnostic** samples two decisions per domain. Check an answer to see the reasoning for every option, then follow **Study this decision** directly to the matching briefing. Your unfinished session stays on the flight deck.
2. **Daily flight** selects eight decisions from due reviews, a priority task, and the wider bank. Task priority combines the domain weight, the number of tasks in that domain, and your smoothed accuracy. **Field manual** lets you search by skill ID, service, or design concern. **Task drill** focuses on a single exam task.
3. **Radio check** asks for a design explanation before revealing a model briefing. Five-card sessions select due cards first, then unseen prompts from briefings you have read. Self-ratings are separate from scored questions. A missed recall returns after ten minutes. Successful recalls return after 1, 3, 7, 14, and then 30 days.
4. **Simulator** lets you adjust queue drain capacity, compare recovery plans, and price alternative S3 traffic paths. **Storm approach** is a five-decision incident with branching consequences and an after-action report. Its clock and numerical examples are fictional training inputs.
5. **Mock exam** draws 75 distinct questions, favors unseen scenarios, and runs for 180 minutes. Flag items and move freely before submission. Closing the app preserves your deadline. Expired sessions submit when the app next opens. The debrief reports raw accuracy, previously unseen accuracy, and missed tasks. Multiple-response items require an exact match.

## Curriculum and scoring

The 123 briefings cover all 115 numbered skills in the 21 tasks of the published SAP-C03 blueprint checked December 9, 2026. Each briefing has a recall prompt and an AWS source. Each of the 126 original scenarios includes a rationale for every choice and a link back to a relevant briefing.

| Domain | Scored weight in AWS guide | Scenarios in each mock |
| --- | ---: | ---: |
| Architecture design and implementation | 25% | 19 |
| Security, compliance, and governance | 25% | 19 |
| Cost-optimized architecture | 15% | 11 |
| Resilience, migration, and continuity | 15% | 11 |
| Operational excellence and automation | 20% | 15 |

AWS scores 65 questions and includes 10 unidentified unscored items. Its passing score is 750 on a scaled 100–1,000 scale. Flight School scores all 75 questions in a mock. Repeated forms can overlap, and raw results are a practice measure. AWS publishes a non-exhaustive blueprint and recommends hands-on experience. See the [AWS SAP-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html) and [certification overview](https://aws.amazon.com/certification/certified-solutions-architect-professional/).

The field manual also links to [Waypoint](https://essencesentry.github.io/aws-lab/) for supplemental SAP-C02 practice. Its 391 questions are outside the current scenario counts and scoring.

## Run from source

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

`npm run portable` writes the standalone app to `dist/architect-flight-school.html`. The same build produces a static site in `dist/`. Serve that directory at the root of an origin for the multi-file version.

## Verify

```sh
npx playwright install chromium
npm test
npm run check
```

Verification covers every micro-lesson on first and repeat attempts, all 115 skill mappings, the 60-second deadline including background time, spacing and XP, and a 75-word content ceiling. It also includes all 2,112 wiring configurations against an independent reachability oracle, all 15 hidden faults, reload and spending behavior, calendar capacity, all 378 studio design combinations, independent engine cases, client checkrides, saved replays, all 14 mobile contracts, a deterministic OpenAI transport fixture, and budget enforcement. The study suite checks blueprint IDs, question structure, offline file loading, exact-match grading, remediation links, recall scheduling, simulations, branching incident outcomes, exam composition, expiry, and backup import/export. The layout check captures desktop, laptop, and phone views.

Built with the [Atelier](https://github.com/EssenceSentry/atelier) review template, React, TypeScript, and Vite. Curriculum data lives in `src/content/`. The offline edition embeds its artwork, fonts, styles, code, and curriculum.
