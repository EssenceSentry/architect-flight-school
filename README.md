# Architect Flight School

Study for AWS Certified Solutions Architect – Professional (SAP-C03) in **400 sequential, one-minute lessons**. Start the next flight, make two decisions, and review the result. Two correct decisions unlock the next flight. If an attempt expires or you miss a decision, retry that same lesson. A mastered lesson can be replayed from the course outline’s neighboring replay menu.

## Open the classroom

On the configured Mac, open [Architect Flight School](http://127.0.0.1:8743/#path). To restart it, double-click **Start Flight School.command** in this repository or in the extracted classroom bundle. The Mac launcher needs Node.js 24 or newer. Keep the classroom process running while using the OpenAI tutor. Get both editions from the [private release](https://github.com/EssenceSentry/architect-flight-school/releases/latest).

For offline study, open **architect-flight-school.html** directly. All lessons, diagrams, scoring and simulations are embedded. The offline hint works without a connection. Open **Back up or restore progress** to move your log between the offline file, classroom or browsers. Earlier Flight School log exports also import.

## The path

The first lesson distinguishes a shared work queue from publish/subscribe fanout. Apply per-entity ordering to a refund, learn to read a directed wiring panel, then switch a link and test whether delivery still meets policy. Subsequent chapters follow the same pattern of learning a distinction, testing it and revisiting it later.

| Lessons | Activity |
| ---: | --- |
| 123 | Learn concepts mapped to all 115 numbered exam skills. |
| 126 | Solve original exam-style scenarios distilled into two small decisions each. |
| 21 | Distinguish close alternatives or calculate a design threshold. |
| 18 | Learn four instrument types and interpret 14 customer briefs. |
| 41 | Run 38 controlled experiments across seven engines and three calculator exercises. |
| 15 | Change wiring and test delivery or isolation across four networks. |
| 30 | Gather evidence and select repairs for 15 incident faults. |
| 21 | Recall current and earlier material at chapter checkpoints. |
| 5 | Restore an airport booking system in a cumulative final sequence. |

The path covers 21 exam tasks across five domains. The source briefing for each concept maps to numbered skills and AWS documentation. Every landing links to an AWS reference. The case cards were drafted from the original keyed scenarios with OpenAI model `gpt-5.4-mini-2026-03-17` and edited for the shorter format. The certification guide defines the scope. Flight School mastery and XP are practice measures. [AWS SAP-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03.html)

The timer starts when you launch a lesson and ends on the second answer or at 60 seconds, including time spent away or reloading. Untimed feedback shows the correct decisions and why they matter. A daily goal counts distinct completed lessons. A perfect flight earns up to 15 XP per lesson per day. An expired attempt earns no credit. At one minute per successful attempt, 400 flights total 6 hours 40 minutes before breaks, retries and optional debrief reading.

## What the simulators do

In each experiment, the customer specifies a target. You change one control, run a fixed workload, and interpret a measurement. The seven engines cover queue scaling, tenant-aware retrieval, cross-account encrypted access, caching, regional recovery, database migration and canary releases. The network simulator checks reachability, forbidden paths and required inspection under failures. The numbers are illustrative training inputs, and the exercises run locally.

The approach draws on AWS’s customer-conversation and build format. Flight School uses a synthetic workload in place of a live cloud deployment so a complete experiment fits inside a lesson. [AWS SimuLearn](https://aws.amazon.com/blogs/training-and-certification/introducing-aws-simulearn-learning-plan-badges-verifiable-proof-of-hands-on-cloud-skills/)

## Ask the in-page OpenAI tutor

During a connected lesson, expand **Ask the OpenAI instructor**, **customer**, or **examiner**. The role follows the lesson. Ask about a design constraint, a tradeoff, or a measurement from your run. The classroom sends the question, recent follow-up context, lesson evidence and applicable observed result to the OpenAI Responses API. The answer key and simulator determine progression.

The server binds to loopback and requests `store: false`. On this Mac, the dedicated credential is stored in Keychain. The classroom reserves a conservative token-cost estimate before sending each request and stops at **$90 per UTC calendar month**. It stops making API calls at **00:00 UTC on March 9, 2027**. The offline course continues after that date. Its ledger covers calls through this classroom. [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)

To enroll the dedicated key on another Mac, run `node server/classroom.mjs --connect` and follow the local enrollment link. On other platforms, provide it to the server as `FLIGHT_OPENAI_API_KEY`. Responses API write permission is required.

## Build and verify

Use Node.js 24 and npm.

```sh
npm ci
npm run portable
npm run classroom
```

The standalone build is `dist/architect-flight-school.html`. For frontend development run `npm run dev`. Install Chromium with `npx playwright install chromium` and run `npm test` and `npm run check`. The suites traverse the entire curriculum, compare both simulation outcomes, check all blueprint skill IDs, exercise mastery and timeout boundaries, and cover the browser’s import/export, OpenAI transport, budget and expiry behavior.

Built with React, TypeScript, Vite and [Atelier](https://github.com/EssenceSentry/atelier). The path assembly and instruments live in `src/course/`, timed progress in `src/minute/`, source bank in `src/content/`, and simulation engines in `src/studio/` and `src/tower/`.
