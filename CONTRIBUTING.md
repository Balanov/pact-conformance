# Contributing to PACT conformance

This action exists so that a merchant can prove, in CI, that its payment trail verifies.

## What helps most

1. **A new rejection case.** A trail that the reference implementation handles wrong, with a vector
   that demonstrates it.
2. **Clearer output.** A failure message that names the rule and shows the offending value.
3. **A second runner.** A container or a compiled entry point, if Node is not available in your CI.

## What does not help

- Dependencies. The action ships with the standard library only, on purpose.
- A lenient mode. A conformance check that can pass a broken trail is not a conformance check.

## Pull requests

Run the vectors before submitting:

```bash
node dist/verify.mjs --vectors vectors/
```

## License

MIT applies to every file here.
