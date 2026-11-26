# Ootle Indexer Check

Original, dependency-free, accessible browser MVP for public Tari Ootle indexer diagnostics. It compares `/health`, `/ready` and `/info`, detects inconsistencies, distinguishes configured retention of transaction bodies, receipts and events, and exports a filtered report. It **never** requests private keys or connects a wallet, signs, spends or submits a transaction. MIT licensed. No affiliation with Tari. Developed with coding-agent assistance, with provenance and test limitations preserved.

## Try the hosted MVP

[Open Ootle Indexer Check](https://luxedigitalnest.github.io/ldn-ootle-indexer-check/). Free static GitHub Pages hosting; no wallet, credentials or payments are needed. [Verified deployment workflow](https://github.com/luxedigitalnest/ldn-ootle-indexer-check/actions/runs/45823446008).

## Run locally

Use Node 22+ for tests and Python 3 for a local static preview:

```sh
npm test
python -m http.server 8080 --bind 127.0.0.1
```

Visit http://127.0.0.1:8080. Live checks issue only the three allowlisted public GET requests to each selected indexer. They require public internet access. Captured mode does not send requests and never claims freshness. To publish, deploy these static files to an HTTPS static host under an authorized free account. No server-side secret or billing service is needed.

## Why this matters

An indexer follows a network; it is not a voting validator. `/ready` means the initial scan is complete, not that a node is fully caught up. Equal epochs between two indexers can be stale, and the indexers belong to one provider, so their agreement is not independent consensus. An absent receipt, event or transaction body may reflect configured retention rather than failed execution. The tool treats boundary epochs conservatively; being within the configured retention window is not a guarantee of availability. A trusted production wallet must perform its own cryptographic proof verification; the reported `verify_substate_proofs` flag is not itself proof verification by this application.

## Evidence and limits

At 10:27:19 and 10:27:31 UTC on November 26, 2026, a connected browser fetched all three public diagnostic endpoints from each official Esmeralda indexer. All six returned HTTP 200. Both reported version 0.56.0, epoch 13422, healthy database/network/epoch manager, readiness HTTP 200, 50-epoch body retention, 1000-epoch receipt and event retention, and proof verification enabled. A browser request from indexer B to indexer A demonstrated CORS response with `Access-Control-Allow-Origin: *`. `capture.mjs` contains the filtered observations used for reproducible offline replay. These are public third-party diagnostic reports, not an independent attestation, a live mainnet deployment or an owner payment. The subsequent deployed-browser checks below tested both Esmeralda and mainnet in read-only mode. No private API or arbitrary endpoints are available. Live transport is bounded; a timeout or malformed response fails closed.

## Sources

- [Official exchange/indexer integration guide](https://ootle.tari.com/guides/exchange-integration/): public indexers, `/ready` semantics and configurable retention; older parts of the guide predate mainnet launch.
- [Official Ootle architecture](https://ootle.tari.com/concepts/architecture/): indexer versus validator roles.
- [Indexer RFC](https://rfc.tari.com/RFC-0331_Indexers): stale inputs, indexer operation and data access.
- [Ootle official launch page](https://tari.com/ootle): mainnet launch November 11, 2026.
- [November contest](https://community.tari.com/t/november-build-contest-thread-mvp/520) and [official general rules](https://community.tari.com/t/ootle-launch-date-and-launch-contest-rules/323): potential entry, not a submitted or awarded project. The public source repo and hosted app are available. An eligible forum account, genuine Tari payment address and qualifying public announcement remain required before contest submission. The core contributor clarified [coding-agent development is allowed](https://community.tari.com/t/ootle-launch-date-and-launch-contest-rules/323/6), with code quality considered.

## QA checkpoint

### Automated regressions

`npm test` passed 41/41 tests on Node 22.16.0 on November 26, 2026, after recovering the original source archive. The tests include 34 core/transport and 7 synthetic DOM tests; synthetic tests are not browser rendering tests. The original local Chromium loopback/offline fixture navigation failed with ERR_BLOCKED_BY_ADMINISTRATOR; this was resolved for manual QA using the authorized connected browser against the public GitHub Pages deployment.

### Deployed-browser QA — November 26, 2026

- Public HTTPS app loaded and exposed labeled network/epoch/record controls and live status regions. On a desktop viewport of 1670 × 884, document scroll width was 1656, without horizontal overflow.
- Captured replay was labeled not live; both sampled epochs were 13422. A record at epoch 13322 was reported within the configured receipt window, without claiming availability.
- Live Esmeralda check at 12:52:15 UTC: all six /health, /ready and /info GET requests returned HTTP 200; both indexers reported epoch 13424 and version 0.56.0. A historical full-body lookup at epoch 13322 correctly reported at/beyond retention, not failed execution.
- Input `abc` was rejected with “Enter a positive integer epoch”. Switching to mainnet cleared the old result and disabled export until new observations arrived.
- Live mainnet check at 12:53:12 UTC: all six public GETs returned HTTP 200; both indexers reported epoch 39496 and version 0.56.0. On both networks the reported body/receipt/event retention was 50/1000/1000 epochs.
- Exercised the real report-export handler in the deployed browser and inspected its generated JSON Blob: 3281 characters, schema `ldn-ootle-indexer-check/1`, mode `live`, network `mainnet`, two observations, both epochs 39496, comparison `REPORTS_AGREE`, and explicit consensus/retention warning. The export generation was verified; a saved file's contents were not independently read from disk.

These are sampled public HTTP observations from two indexers operated by the same provider, not independent consensus, proof of transaction settlement, or verification of record availability. No wallet transaction, payment, or contest submission was made. Cross-browser/mobile and accessibility audits beyond the observed labels/status and desktop layout are not claimed.
