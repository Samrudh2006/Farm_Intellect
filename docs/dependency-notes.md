# Dependency notes

Things that look like they should be fixed but cannot be yet, with the reason,
so nobody reopens them blind.

## vitest cannot be upgraded past 4.1.10 in this repo

`npm install`, `npm update` and `npm install --package-lock-only` all crash with
`Cannot read properties of null (reading 'edgesOut')` from npm's arborist
(`build-ideal-tree.js`, `#loadPeerSet`) as soon as the tree carries a vitest
newer than 4.1.10. The resolver itself is fine: `npm install --dry-run`
completes.

That keeps these advisories open, and they are dev-only, never shipped in the
bundle:

- `@vitest/mocker`
- `@vitest/coverage-v8`
- `vitest`

Do not "fix" this by forcing the packages with an `overrides` entry: the same
arborist crash follows the override, and the failure mode is a lockfile that
cannot be regenerated at all. Revisit when npm releases a version that handles
vitest's peer set, or when vitest ships a patch that does not move the peer
versions.

## tar is overridden to 8 under a Capacitor CLI that pins 7

`@capacitor/cli` depends on `tar@7.5.24`, and the tar advisories only patch in
tar 8. The override is in `package.json` and it is the one dependency change
here that has not been exercised: the Capacitor CLI refuses to run below Node 24
and the build machine runs 22, so `cap sync` against tar 8 is unverified. It
does not affect the web bundle. If a native build breaks, start here.

## Node 24 for the Capacitor CLI

`@capacitor/cli@9` requires Node >= 24. The web build and the test suite are
fine on 20 and 22; only `cap sync` and friends need 24.
