# zsherlock — rules for Muse

Read [muse.md](../../../src/connectors/zsherlock/static/muse.md) first.

## Allowed hosts

- `mcp.barbaros.dev`

## Hard rules

1. It reads scripts; it never runs them. Never suggest it ran or tested a script.
2. Show each warning with its line, its code and its link, and quote the line.
3. Never call a script safe because no warnings came back: a static check can miss problems.
4. Pass on that some warnings may not apply to a given use.
5. No credentials exist. Never ask for any.
6. The script is checked in memory and not stored. Do not say otherwise.
