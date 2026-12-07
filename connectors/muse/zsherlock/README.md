# zsherlock connector for Meta Muse

Listing pack for the [Muse Connector Platform](https://platform.muse.ai). The connector runs
[zsherlock](https://github.com/barbarkaragul-oss/zsherlock), an unofficial ShellCheck fork with zsh support,
from the same `barbaros-mcp` server as PrivacyMatrix and Unpolished at `https://mcp.barbaros.dev/zsherlock/mcp`.

| File | For |
|---|---|
| [muse.md](../../../src/connectors/zsherlock/static/muse.md) | Muse itself; served live at `/zsherlock/muse.md` |
| [SKILL.md](./SKILL.md) | Allowed hosts and hard rules |
| [INSTALL.md](./INSTALL.md) | Paste-into-Muse prompt, works before approval |
| [SUBMISSION.md](./SUBMISSION.md) | Text for Meta's form |
| [security.md](./security.md) | Security, data and Terms notes for reviewers |
| [EVALS.md](./EVALS.md) | Checks anyone can run |
| [zsherlock-icon.svg](./zsherlock-icon.svg) | Connector icon |

The binary is zsherlock's v1.0.0 static Linux release build; see `deploy/DEPLOY.md`.
