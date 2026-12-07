# Try zsherlock in Muse before directory approval

Paste this into a Muse chat:

```
Build a custom connector for zsherlock, which checks shell scripts (zsh, bash, sh) for bugs without running them.

Read the brief first: https://mcp.barbaros.dev/zsherlock/muse.md
MCP server: https://mcp.barbaros.dev/zsherlock/mcp (Streamable HTTP, JSON responses, no auth)

Rules: no credentials; allowed host mcp.barbaros.dev; show each warning with its line, code and link; never
call a script safe because no warnings came back.

When it works, check this zsh script:
for f in $(ls *.txt); do
  rm -rf $dir/$f
done
```
