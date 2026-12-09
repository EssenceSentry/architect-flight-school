# Architect Flight School

A personal study app for the AWS Certified Solutions Architect – Professional exam (SAP-C03). The field manual, recall prompts, scored scenarios, and simulations all run locally. The app requires no account or API key.

## Open the app

Download **architect-flight-school.html** from the [private release](https://github.com/EssenceSentry/architect-flight-school/releases/latest), then open it in a modern browser. Keep the file at a stable path and use the same browser profile. Use **Logbook → Export log** to back up progress or move between devices. AWS references and the linked Waypoint archive need an internet connection.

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

The test checks blueprint IDs, question structure, offline file loading, exact-match grading, remediation links, recall scheduling, simulations, branching incident outcomes, exam composition, expiry, and backup import/export. The layout check captures desktop, laptop, and phone views.

Built with the [Atelier](https://github.com/EssenceSentry/atelier) review template, React, TypeScript, and Vite. Curriculum data lives in `src/content/`. The offline edition embeds its artwork, fonts, styles, code, and curriculum.
