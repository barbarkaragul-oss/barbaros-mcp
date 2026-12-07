# zsherlock — end-to-end checks

No credentials needed. Use `http://127.0.0.1:8101` instead of `https://mcp.barbaros.dev` to test locally.

## 1. Initialize

```bash
curl -sS --http1.1 -m 20 -X POST 'https://mcp.barbaros.dev/zsherlock/mcp' \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"muse","version":"1.0.0"}}}'
```

Expect one JSON object with `result.serverInfo.name` = `"zsherlock"`.

## 2. Tool list

Expect exactly one tool, `check_script`, with `annotations.readOnlyHint` = true.

## 3. zsh is not bash

`check_script` with `"#!/bin/zsh\nname=$1\nprint -r -- Hello ${(U)name}\n"`: expect no findings.
The same with `"#!/bin/sh\nname=$1\necho Hello $name\n"`: expect `SC2086` on line 3 with
`wiki` = `https://www.shellcheck.net/wiki/SC2086` and `source_line` = `echo Hello $name`.

## 4. A dangerous delete

```bash
curl -sS -X POST 'https://mcp.barbaros.dev/zsherlock/mcp' \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"check_script","arguments":{"script":"#!/bin/zsh\nfor f in $(ls *.txt); do\n  rm -rf $dir/$f\ndone\n"}}}'
```

Expect `SC2045` (error) on line 2 and `SC2115` (warning) on line 3.

## 5. Shell choice

`{"script":"#!/bin/sh\necho hi\n","shell":"zsh"}`: `shell` = zsh, `shell_source` = given.
`{"script":"echo hi\n"}`: `shell` = bash, `shell_source` = default.

## 6. Every answer carries the note

Every response text contains "reads the script without running it".

## 7. Limits and transport

- A script over 30,000 characters: a tool error, not a crash.
- A script with more than 200 warnings: `shown` = 200, `total` larger, the text says how many are not shown.
- `GET https://mcp.barbaros.dev/zsherlock/mcp` returns 405.
- `https://mcp.barbaros.dev/zsherlock/muse.md` and `/zsherlock/llms.txt` return 200.
