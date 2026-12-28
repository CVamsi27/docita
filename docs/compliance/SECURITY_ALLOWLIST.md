# Security Allowlist

Dependency exceptions must name an owner, compensating control, and expiration.
Expired exceptions block release. Keep OSV and pnpm audit exceptions aligned.

There are no active exceptions. When an exception expires, remove its entries
from both `osv-scanner.toml` and `pnpm.auditConfig` in `package.json`.
Run `pnpm check:dependency-exceptions` and review the audit separately.
The exception check only verifies the suppression policy.

## Retired exceptions

GitHub [withdrew the braces advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
on 23 October 2026. Its exception expired on 12 November 2026. Both scanners
now run without that ignore. This change leaves dependency versions intact.

PR #320 remediation updates `astro>http-cache-semantics` to 4.3.0 and
`@tailwindcss/typography>postcss-selector-parser` to 7.1.6 or later. Older OSV
exceptions for already-remediated dependencies have been removed.
