# zsherlock for Muse

zsherlock checks shell scripts (zsh, bash, sh, dash, ksh, busybox) for bugs and risky code by reading them. It
is an unofficial fork of ShellCheck that also understands zsh: https://github.com/barbarkaragul-oss/zsherlock

## When to use it

Someone shares a shell script, a shell function, a dotfile such as `.zshrc`, or a one-line command, and asks
whether it is right, why it fails, or how to make it safer.

## Tool

`check_script` (read-only)

- `script` (required): the text, up to 30,000 characters.
- `shell` (optional): zsh, bash, sh, dash, ksh or busybox. Without it, the script's `#!` line decides; without
  that, bash.
- `severity` (optional): the lowest level to report (error, warning, info, style). The default reports all.

It returns each warning with its line, column, level, code (for example SC2086), a link to the ShellCheck wiki
page that explains the code, and the line it is on.

## How to show the answer

Show each warning with its line and code, quote the line, and give the link. Say that a static check reads the
script without running it, so it can miss problems and some warnings may not apply. Never say a script is safe
because no warnings came back.

## Privacy

The script is checked in memory and is not stored or logged. The server logs only the time, the path, the status
and the duration of each request.
