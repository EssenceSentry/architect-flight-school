# Architect Flight School

Study for AWS Certified Solutions Architect – Professional (SAP-C03) in **683 short, self-paced lessons**. Aim for about a minute per lesson. Take as long as you want to reason, read a result or ask the tutor follow-up questions. Your attempt stays open when you switch apps, close the browser or return another day. Before a lesson uses a new AWS service, the path gives it a separate introductory card with its purpose, a concrete example and an input-to-outcome diagram. The opening sequence introduces the waiting line in Amazon SQS, then topics and subscribers in Amazon SNS, then compares them. Your progress remembers which introductions you have read. **Review the services in this card** reopens their definitions. Each lesson opens with a paragraph that explains the concept. Reading cards let you continue immediately or check your understanding. Applied lessons let you continue after working through the decisions, with missed answers available for review.

## Study online

[Open Architect Flight School](https://essencesentry.github.io/architect-flight-school/). The public edition includes every lesson, exhibit and simulator. Progress stays in your browser. Tap the floating chat bubble, open **Tutor settings**, enter your own OpenAI API key, and select **Use this key** to enable the lesson tutor and customer interviews. Your browser sends questions and lesson context directly to the OpenAI Responses API using your account. Reloading or closing the tab clears the key. **Remove key** clears it immediately.

## Open the classroom

On the configured Mac, open [Architect Flight School](http://127.0.0.1:8743/#path). To restart it, double-click **Start Flight School.command** in this repository or in the extracted classroom bundle. The Mac launcher needs Node.js 24 or newer. Keep the classroom process running while using the OpenAI tutor. Get the editions from the [release](https://github.com/EssenceSentry/architect-flight-school/releases/latest).

For offline study, open **architect-flight-school.html** directly. All lessons, diagrams, scoring and simulations are embedded. The offline hint works without a connection. Open **Back up or restore progress** to move your log between the offline file, classroom or browsers. Earlier Flight School log exports also import.

## Install on a phone

For the public edition, open the study link in Safari on iPhone or Chrome on Android. Use **Share → Add to Home Screen** or the Chrome **Install app** menu. The course saves lessons and illustrations for offline use. Personal-key tutoring requires an internet connection.

For a private paired classroom, on your Mac, double-click **Start Mobile Classroom.command** in the classroom bundle. Keep the launcher open for live tutoring. It opens the [phone setup page on this Mac](http://127.0.0.1:8743/mobile-setup) with the private Wi-Fi HTTPS address, a public certificate for your phone and a one-use pairing code. Follow that page while both devices are on the same private network. Only the Mac can display the pairing code. Each paired device receives its own secure cookie. The OpenAI credential stays on the Mac.

Once paired, use **Share → Add to Home Screen** in iPhone Safari or **Install app** in the Android Chrome menu. Wait for the offline-ready message under **Install on a phone or computer**. After installation, lessons, scoring and simulators work disconnected. The live tutor requires a connection to the Mac. Mobile OS certificate setup differs by device. [Apple certificate trust](https://support.apple.com/en-us/102390) · [Android certificate settings](https://support.google.com/pixelphone/answer/2844832)

For a web host with existing HTTPS, extract the static PWA ZIP into one directory and serve its index. It installs under the same path and works offline. The desktop standalone HTML opens directly from disk. The connected Mac classroom and its paired devices share lesson progress, instructor memory, receipts and the current conversation. Offline edits reconcile on reconnect. Static and single-file editions keep a browser-local log and support manual export/import.

## Illustrated lessons

Every lesson and adaptive example has an individually generated engineering exhibit. In the first lesson, a feeder sends one ticket to a worker while a duplicating press makes a copy for each subscriber. Tap the expand control to inspect the mechanism. Read the caption for the corresponding architecture rule.

![Two cobalt machines illustrate SQS work distribution and SNS fanout.](public/infographics/1.1--0.webp)

Follow the visual lesson path to see what you have finished and what comes next. Select a completed stop to revisit it. **Previous lesson** and **Previous card** take you back as you study, and **Resume learning** returns to your active attempt.

Each card explains its concept in the main text. Most exhibits appear alongside the explanation. The memory exercise, fresh exam cases and adaptive challenge examples reveal their drawings in the debrief. The installed app saves the full gallery for offline study, and the portable HTML carries it inside the file. Image viewing uses no tutor credit.

## The path

The first lesson uses ticket printing to distinguish a shared work queue from publish/subscribe fanout. Learn FIFO message groups and retry-safe processing before applying them to refunds, then trace a subscription in the wiring lab. Later wiring variations return between new topics. Subsequent chapters follow the same pattern of learning a distinction, testing it and revisiting it later.

| Lessons | Activity |
| ---: | --- |
| 12 | Interview the owner, rewind a double charge, read four artifacts, rebuild the request path, test worker cost curves, chair an egress review and carry the ledger through three cutover lessons. |
| 8 | Build Marquee Tickets through launch, sellout, acquisition and regional recovery. Compare both designs in three animated drills. |
| 15 | Work five exam dossiers across the path in three encounters each: identify a constraint, reject a plausible distractor and solve a fresh case. |
| 21 | Revisit a past decision in an adaptive review slot. Instructor memory selects the example inside the fixed path. |
| 174 | Study every technical briefing in short field lessons, followed by application questions. |
| 53 | Compare service choices across all 105 entries on AWS’s published in-scope list. |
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

The [exam coverage map](docs/exam-coverage.md) links all 115 numbered skills to required lessons and all 105 named services or features to assessed decisions. The build checks the teaching text against the source briefings. The field-lesson questions were drafted with the same OpenAI model and edited. Use lesson time as a study estimate. Reading advances the path and counts toward the daily goal. Practice answers earn XP, and older timed-out attempts can resume with their answers intact.

## Marquee ticketing labs

The first new lab follows the arena sellout. Ask the box-office owner one question and use the reply to evaluate two recovery offers. In the connected classroom the OpenAI customer answers using the selected fact. The signed-off notes are available offline. Later lessons revisit the same checkout system through a payment replay, a hidden request path, a six-line policy, a route table, a bill, and ECS deployment events.

The worker comparison uses an illustrative rate card. Move the volume slider to see where the two costs cross. The architecture review asks you to choose a measurement before weighing competing proposals. Three migration lessons preserve the ledger positions and write owner across the freeze, verification and routing change.

## Readiness, memory and handoff

Open **Readiness and answer history** on the path to inspect dated decisions, selected answers, explanations and sources. Fresh independent cases are the first completed attempts on new transfer scenarios or original adaptive examples without help requested. Retries and helped attempts are kept separately. Imported older mastery has no retrospective receipts.

Use **Explain your reasoning** before submitting a decision. The instructor remembers the latest missed answer or explanation per topic and uses it when relevant. **Instructor memory** shows exactly what is saved and offers a clear control. Historical answers remain available for the readiness report. The connected classroom stores handoff data privately on the Mac in its classroom SQLite database. The same one-use phone pairing controls access. Send a radio question to share the applicable learning context with OpenAI.

## What the simulators do

In each experiment, the customer specifies a target. You change one control, run a fixed workload, and interpret a measurement. The seven engines cover queue scaling, tenant-aware retrieval, cross-account encrypted access, caching, regional recovery, database migration and canary releases. The network simulator checks reachability, forbidden paths and required inspection under failures. The numbers are illustrative training inputs, and the exercises run locally.

The approach draws on AWS’s customer-conversation and build format. Flight School uses a synthetic workload in place of a live cloud deployment so a complete experiment fits inside a lesson. [AWS SimuLearn](https://aws.amazon.com/blogs/training-and-certification/introducing-aws-simulearn-learning-plan-badges-verifiable-proof-of-hands-on-cloud-skills/)

## Ask the in-page OpenAI tutor

Tap the floating chat bubble in the lower-right corner to open the OpenAI tutor. Close it to keep reading in the same place. The role follows the lesson. Your recent conversation stays with the current attempt when you reload. Ask about a design constraint, a tradeoff, or a measurement from your run. The classroom sends the question, recent follow-up context, lesson evidence and applicable observed result to the OpenAI Responses API. The answer key and simulator determine progression.

The server binds to loopback and requests `store: false`. On this Mac, the dedicated credential is stored in Keychain. The classroom reserves a conservative token-cost estimate before sending each request and stops at **$90 per UTC calendar month**. It stops making API calls at **00:00 UTC on March 9, 2027**. The offline course continues after that date. Its ledger covers calls through this classroom. [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)

To enroll the dedicated key on another Mac, run `node server/classroom.mjs --connect` and follow the local enrollment link. On other platforms, provide it to the server as `FLIGHT_OPENAI_API_KEY`. Responses API write permission is required.

## Build and verify

Use Node.js 24 and npm.

```sh
npm ci
npm run portable
npm run classroom
```

The standalone build is `dist/architect-flight-school.html`. For frontend development run `npm run dev`. Install Chromium with `npx playwright install chromium webkit` and run `npm test` and `npm run check`. The suites traverse the entire curriculum, compare both simulation outcomes, check all blueprint skill IDs, exercise mastery and multi-day resumption, and cover the browser’s import/export, OpenAI transport, budget and expiry behavior.

Built with React, TypeScript, Vite and [Atelier](https://github.com/EssenceSentry/atelier). The path assembly and instruments live in `src/course/`, self-paced progress in `src/minute/`, source bank in `src/content/`, and simulation engines in `src/studio/` and `src/tower/`.
