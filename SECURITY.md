# Security policy

## Supported versions

NetWatch is a static site deployed from the `main` branch. Only the current `main` is supported.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it privately through [GitHub's private vulnerability reporting](https://github.com/Xasve/netwatch/security/advisories/new) instead.

Include what an attacker could do, the steps to reproduce it and the browser you used. The maintainer will reply in the advisory, work on a fix with you there, and credit you when the fix is published unless you prefer otherwise.

## Scope

The most likely problems are in how the page handles data it does not control:

- text from a status API that ends up in the page as markup (everything is meant to pass through the escaping `html` template in `src/lib/html.js`);
- a URL from a status API or the service registry that is opened as a link;
- anything in `scripts/`, which download public data when a maintainer runs them.

The status providers' own sites and APIs are out of scope. Report problems with those to the provider.
