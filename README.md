<div align="center">
  <h1>PACT conformance</h1>
  <p><a href="https://github.com/Balanov/pact-conformance/actions/workflows/ci.yml"><img src="https://github.com/Balanov/pact-conformance/actions/workflows/ci.yml/badge.svg" alt="CI"></a> <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT license"></a> <a href="https://github.com/Balanov/pact-conformance"><img src="https://img.shields.io/github/stars/Balanov/pact-conformance?style=flat-square&label=stars" alt="Stars"></a></p>
  <p><strong>A GitHub Action that proves a PACT payment trail is verifiable.</strong></p>
  <p>one step in your CI · fails the build on any rejection · zero dependencies</p>
  <p>
    <a href="#use">Use it</a> ·
    <a href="#badge">Badge</a> ·
    <a href="https://github.com/Balanov/pact">PACT format</a> ·
    <a href="README_RU.md">Русский</a>
  </p>
</div>

<a href="https://raw.githubusercontent.com/Balanov/pact-conformance/main/docs/readme/field-note.svg?inline=1"><img width="100%" src="https://raw.githubusercontent.com/Balanov/pact-conformance/main/docs/readme/field-note.svg?inline=1" alt="Same amount. Missing consent."></a>

<details>
<summary><strong>Compare the two trails and the rejection codes</strong></summary>

| Step | A · verified | B · rejected |
|---|---|---|
| Offer | EUR 146 | EUR 146 |
| Consent | Present | Missing |
| Commit | Linked | Chain break |
| Receipt | EUR 146 | EUR 146 |

The verifier returned `chain_break` and `missing_consent` for B. A consistent record cannot establish that a person actually agreed or that funds changed hands.

**[Inspect the no-consent vector](https://github.com/Balanov/pact-conformance/blob/b14d2211379e9c1a96bd0a822336de07ddb048ea/vectors/no-consent.json)**

</details>

**The problem.** A payment trail in CI is only useful if the build fails when the trail is wrong.

**What you get.**

- A GitHub Action: point it at a trail, it fails the build on any rejection.
- Zero dependencies, no account, no service.
- Checks the same vectors the format publishes.
- Ships a badge, so a passing implementation can show it.
- Works for the reference implementation and for yours.
- MIT.


<div align="center">
  <p><strong>A receipt is not proof. The chain is.</strong></p>
</div>

If your agent can spend money, somebody has to be able to check afterwards that what happened is
what was agreed. This action does that check, in your CI, on every commit.

PACT here means Protocol for Agent-initiated Commerce Transactions - the format in [github.com/Balanov/pact](https://github.com/Balanov/pact), not the unrelated PACT by openpactprotocol.

## Use

Add it to a workflow that runs when a payment trail changes:

```yaml
name: PACT conformance
on:
  push:
    paths: ["**/trail*.json"]
  pull_request:
  workflow_dispatch:

jobs:
  pact:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: Balanov/pact-conformance@v1
        with:
          trail: examples/trail.json
          policy: policy.json
```

The action exits 0 when the trail is internally consistent and permitted, 1 on any rejection, and
2 on a usage error. It prints the rejection codes, so a failing build tells you exactly which rule
broke.

To check an implementation against the conformance vectors instead of a single trail:

```yaml
      - uses: Balanov/pact-conformance@v1
        with:
          vectors: vectors/
```

## Badge

Badge your own workflow, not this repository: the action runs inside your workflow, so the badge
points at your run.

```markdown
[![PACT conformance](https://github.com/OWNER/REPO/actions/workflows/pact-conformance.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/pact-conformance.yml)
```

Name the workflow `pact-conformance` (or change the path in the badge URL) and the badge turns green
when your trail verifies.

## What it checks

Digest integrity, chain continuity, consent binding, commit idempotency, receipt binding, amount
and currency agreement, offer expiry, consent signature, and the policy limits you supply. The
rules are the ones in [PACT](https://github.com/Balanov/pact) `SPEC.md`, section 5, and the
implementation is the reference one - so a green badge means a second implementation agrees.

## Boundaries

- The action reads files from your checkout. It opens no network connection and loads no plugins.
- A green badge means the trail is internally consistent. It does **not** prove that money moved,
  that a human approved anything, or that goods were delivered.
- Policy is supplied by your repository, never by the trail.

## Related

- [PACT](https://github.com/Balanov/pact) - the format, the spec and the conformance vectors.
- [attest](https://github.com/Balanov/attest) - the same verifier as a standalone Go binary.
- [pact-store](https://github.com/Balanov/pact-store) - a reference merchant to produce a trail.

## Related projects

- [latch](https://github.com/Balanov/latch) - one tiny HTTPS contract between any agent and any service.
- [verdict](https://github.com/Balanov/verdict) - a local semantic verifier for agent tool calls.
- [held](https://github.com/Balanov/held) - held-out measurement for claimed AI and robot improvements.
- [priemka](https://github.com/Balanov/priemka) - acceptance gates for AI systems before production.

- [balanov.pro](https://balanov.pro/ai-agent-platform/) - the wider ecosystem: practical pages on AI agents, contracts and verification (in Russian).

## License

MIT. See [LICENSE](LICENSE).
