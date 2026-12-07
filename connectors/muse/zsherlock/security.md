# zsherlock × Muse — security and data note

For Meta functional / security / legal review.

## Trust boundary

```
User → Muse → https://mcp.barbaros.dev/zsherlock/mcp → zsherlock process (stdin) → answer
```

No model is called, no third party is contacted, and nothing is written anywhere except an empty temporary
directory that is removed after each check.

## Auth

None. There is nothing to put in Muse's credential store, and the connector never asks for a login or key.

## Data the connector sees (Muse Connector Terms §4.3)

- `check_script` receives the script the user asks it to check, and optionally a shell name and a warning
  level. A script can contain personal or secret values (paths, host names, tokens), so it is treated as
  sensitive: it is used only to produce the warnings for that request (§4.3(a)).
- The answer sends back, to the same caller, the warnings and the text of each line that has one, so the user
  can see where the problem is.
- Retention (§4.3(f)): none. The script is not stored, cached, logged or shared, and is discarded when the
  response is sent. The server has no database.

## Running a binary on user input

- The script is passed to zsherlock on stdin. It is **never executed**: zsherlock is a static analyser. A test
  sends a script that would create a file and checks that the file does not appear.
- zsherlock runs without a shell (`spawn`, fixed argument list), with `--norc` (no rc file), without `-x` (it
  does not open files named by `source`), in a fresh empty temporary directory, with only `PATH`, `LANG` and
  `HOME` set, and is killed after 10 seconds. Its stderr is discarded, since it could quote the script.
- At most two checks run at once, so memory stays bounded; a third gets a tool error asking to try again.
- The binary is zsherlock v1.0.0's static Linux build from its GitHub release, checked against the release's
  SHA-256 digest (and covered by GitHub build provenance).

## Logging

The application logs timestamp, method, path, status code and response time. Request bodies, and so scripts,
are never logged, by the application or by nginx. No IP address is logged: nginx uses an IP-free format for
mcp.barbaros.dev. The rate limiter holds the client IP in memory for up to a minute and never writes it.

## Privacy notice (§4.3(c))

https://barbaros.dev/privacy.html, section "Connectors and APIs", states what a zsherlock check receives and
that it is not stored.

## Scope

Exactly one read-only tool, `check_script`, documented in [muse.md](./muse.md) and
https://mcp.barbaros.dev/zsherlock/llms.txt. It cannot change anything. Other paths: the static docs
(`/zsherlock/`, `/zsherlock/muse.md`, `/zsherlock/llms.txt`) and `/healthz`.

## Accuracy

Each warning names its ShellCheck code and links to the page that explains it. Every answer says that a static
check reads the script without running it, so it can miss problems and some warnings may not apply, and the
server instructions tell Muse never to call a script safe because no warnings came back. zsherlock's false-alarm
rate on unseen zsh code was measured (4.0% of 200 warnings, two blind labellers); method and data are public.

## Abuse

Scripts are limited to 30,000 characters and request bodies to 64 KB (413 above). A per-client rate limit of
about 50 requests per second (bursts of 100) applies in the application and in nginx, with 429 and
`Retry-After`; zsherlock itself runs at most twice at a time.

## Security contact

https://barbaros.dev/#contact, or the email of the Muse developer account. Incidents involving user data
would be reported to vendor-incident@meta.com within 48 hours (Terms §4.3(b), docs §4.8).
