# Ootle Indexer Check

Original, dependency-free, accessible browser MVP for public Tari Ootle indexer diagnostics. It compares `/health`, `/ready` and `/info`, detects inconsistencies, distinguishes configured retention of transaction bodies, receipts and events, and exports a filtered report. It **never** requests private keys or connects a wallet, signs, spends or submits a transaction. MIT licensed. No affiliation with Tari. Developed with coding-agent assistance, with provenance and test limitations preserved.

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

At 10:27:19 and 10:27:31 UTC on November 26, 2026, a connected browser fetched all three public diagnostic endpoints from each official Esmeralda indexer. All six returned HTTP 200. Both reported version 0.56.0, epoch 13422, healthy database/network/epoch manager, readiness HTTP 200, 50-epoch body retention, 1000-epoch receipt and event retention, and proof verification enabled. A browser request from indexer B to indexer A demonstrated CORS response with `Access-Control-Allow-Origin: *`. `capture.mjs` contains the filtered observations used for reproducible offline replay. These are public third-party diagnostic reports, not an independent attestation, a live mainnet deployment or an owner payment. Mainnet is an optional public read-only network and not tested live here. No private API or arbitrary endpoints are available. Live transport is bounded; a timeout or malformed response fails closed.

## Sources

- [Official exchange/indexer integration guide](https://ootle.tari.com/guides/exchange-integration/): public indexers, `/ready` semantics and configurable retention; older parts of the guide predate mainnet launch.
- [Official Ootle architecture](https://ootle.tari.com/concepts/architecture/): indexer versus validator roles.
- [Indexer RFC](https://rfc.tari.com/RFC-0331_Indexers): stale inputs, indexer operation and data access.
- [Ootle official launch page](https://tari.com/ootle): mainnet launch November 11, 2026.
- [November contest](https://community.tari.com/t/november-build-contest-thread-mvp/520) and [official general rules](https://community.tari.com/t/ootle-launch-date-and-launch-contest-rules/323): potential entry, not a submitted or awarded project. An actual public source repo and usable app, eligible account, genuine payment address and public announcement are still required before submission.

## QA checkpoint

`npm test` runs core regressions and a dependency-free synthetic DOM event harness, not browser rendering. The local Chromium environment returned `ERR_BLOCKED_BY_ADMINISTRATOR` for both a loopback preview and an entirely intercepted offline fixture origin; full browser UI and rendering QA remain pending. `browser_qa.py` is a reproducible offline Playwright test harness for an environment that permits browser navigation. No preview image or successful browser execution is claimed. Real connected-browser HTTP endpoint checks were separate from this synthetic UI harness.
