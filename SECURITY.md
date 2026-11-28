# Security policy

## Reporting

Report a vulnerability privately through GitHub's security advisory form for this repository.

## Threat model

The action reads files from the checkout of the repository that uses it. It opens no network
connection, loads no plugins, and reads no secrets. The only input it trusts is the policy file
from the same repository.

## Known boundaries

- A passing conformance check proves the trail is internally consistent. It does not prove that money
  moved, that a human approved anything, or that goods were delivered.
- The implementation is the reference one from Balanov/pact, versioned with this action. Pin a
  release tag if you need reproducibility.
