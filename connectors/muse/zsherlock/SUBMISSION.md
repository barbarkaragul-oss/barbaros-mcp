# Muse Connector Platform — zsherlock submission pack

Submit at https://platform.muse.ai ("Submit a connector"), signed in with the same Meta account as
PrivacyMatrix and Unpolished. **Do not submit until every check in [EVALS.md](./EVALS.md) passes against the
live endpoint.**

**Status: live (2026-12-07).** `https://mcp.barbaros.dev/zsherlock/mcp` answers initialize, tools/list and
tools/call; the static pages return 200. Not submitted yet.

Lessons from PrivacyMatrix and Unpolished:
- **Work email** must be the address of the signed-in Meta account.
- **"API or MCP documentation" takes exactly one URL.**
- After submitting, finish **Technical details** at once: Verify server (publish the challenge file under
  `/var/www/muse-challenge/` before it expires), Credentials, Test, MCP listing. PrivacyMatrix waited 11
  weeks in "Submitted" because a challenge expired; it moved to "In review" the day these were done.

---

## Step 1 — Overview

**Connector name**
```
zsherlock
```

**Company or developer**
```
Barbaros Karagülmez (barbaros.dev)
```

**Product website**
```
https://github.com/barbarkaragul-oss/zsherlock
```

**Example prompts**
```
Why does this line in my .zshrc not work?
Check this backup script before I put it in cron.
Is this rm -rf command safe to run?
Find the bugs in this bash function.
My Mac uses zsh. Will this script from a bash tutorial work there?
```

**Connector icon**: [zsherlock-icon.svg](./zsherlock-icon.svg) (SVG, square viewBox)

**Payments**: My connector does not accept payments

**Your name**: Barbaros Karagülmez · **Work email**: the address of the signed-in Meta account

**Support email or URL**
```
https://barbaros.dev/#contact
```

**Your privacy policy**
```
https://barbaros.dev/privacy.html
```

**Your terms of service**
```
https://barbaros.dev/terms.html
```

**Anything else? (optional)**
```
Brief (read this first): https://mcp.barbaros.dev/zsherlock/muse.md
MCP (no auth): POST https://mcp.barbaros.dev/zsherlock/mcp. Streamable HTTP, JSON responses, 1 read-only tool.
Connector source (MIT): https://github.com/barbarkaragul-oss/barbaros-mcp
zsherlock source (GPL-3.0): https://github.com/barbarkaragul-oss/zsherlock

zsherlock is an unofficial fork of ShellCheck, the widely used linter for shell scripts, with support for zsh, the default shell on macOS. ShellCheck itself refuses zsh scripts. The connector's one tool, check_script, reads a script without running it and returns each problem with its line, level, ShellCheck code, the line itself and a link that explains it.

Why it helps beyond the browser and beyond the model reading the script: the check is deterministic and rule-based, and it knows how zsh differs from bash (zsh does not split unquoted parameters, so a warning that is right for bash is a false alarm in zsh). On zsh code nobody had read before, 4.0% of its warnings were false alarms (8 of 200, labelled blind by two reviewers); the method and data are in the README.

The script is passed to zsherlock on stdin and is never run, written to disk, stored or logged. Same developer and server as the PrivacyMatrix (2026-09-21) and Unpolished (2026-09-26) connectors.
```

---

## Step 2 — Technical specs

**Connection type**: Existing MCP

**Hosted MCP endpoint**
```
https://mcp.barbaros.dev/zsherlock/mcp
```

**API or MCP documentation** (one URL only)
```
https://mcp.barbaros.dev/zsherlock/muse.md
```

**Access requirements**
```
Public. No account, API key or OAuth. Any Muse user, any region. Scripts up to 30,000 characters, 10 seconds per check, two checks at a time on the server (a third gets a "try again in a few seconds" tool error). At most 200 warnings per answer, the most severe first; counts cover all. Read-only; the script is never run and not stored. Fair-use rate limit of about 50 requests per second per client (429 with Retry-After on excess).
```

**Authentication methods**: leave `API keys`, `OAuth with PKCE` and `Other` unchecked.

**Tool annotations** (for the portal or the documentation)
```
check_script: Read. Not sensitive. readOnlyHint true, destructiveHint false, idempotentHint true, openWorldHint false.
```

---

## Step 3 — Data processing questionnaire (draft answers)

- **What data the connector accesses and why:** the script text the user asks it to check, and optionally the
  shell name and the lowest warning level. Only to run the check for that request.
- **How it is protected:** HTTPS only. The script goes to the zsherlock process on stdin; it runs with no
  rc file, without following `source`, in an empty temporary directory, with a minimal environment, and is
  killed after 10 seconds.
- **Who it is shared with:** nobody. No third party, no model.
- **How long it is kept:** not kept. It is discarded when the answer is sent; the temporary directory is
  removed. The server has no database.
- **Logs:** time, method, path, status, bytes and duration. No request bodies and no IP addresses.

## Step 4 — Review

Three checkboxes, including the Muse Connector Terms. See [security.md](./security.md).

## After you click submit

Request id: `897122ab-9a69-48c1-aaa6-580ac26a93dd`
Submitted on: 7 Dec 2026 (by the user, in the portal)

Technical details, same day: Verify server verified 13:37 (challenge expires 14 Dec 2026), Credentials =
Unauthenticated, Test passed ("Muse listed 1 tool"), MCP listing zsherlock 0.2.0, protocol 2025-11-25,
1 tool (check_script, Read-only, Idempotent), 0 resources, 0 prompts. Status: Technical details "In review",
1/3.

Data questionnaire (new 7-page form), submitted by the user 7 Dec 2026, "Completed" (2/3):
organisation, licensed actions, other features, sensitive data types: none of these. Processing countries:
Finland, Turkey. Q5 we do not keep Muse user data. Q7 cross-border yes, arrangement: legal exception
needed to provide the user's service. Q8 provider Hetzner Online GmbH, data centre hosting, Finland.
Q9 no disclosures. Q10 check lawfulness, share minimum data. Q11: yes to all six, passwords not
applicable; no SOC 2/ISO upload. Business verification: the user sent their ID to Persona as an
individual the same day ("Awaiting verification decision"); the submission moved to "In review" on 7 Dec 2026.
