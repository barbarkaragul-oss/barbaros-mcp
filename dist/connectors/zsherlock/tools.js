import { z } from 'zod';
import { MAX_SCRIPT_CHARS, SEVERITIES, SHELLS, runZsherlock, shellFromShebang, zsherlockVersion, } from './run.js';
export const PROJECT_URL = 'https://github.com/barbarkaragul-oss/zsherlock';
/** Shown with every answer. */
export const NOTE = 'zsherlock reads the script without running it (static analysis), so it cannot see what the script does at run ' +
    'time, and some warnings may not apply to a given use. The script is checked in memory and is not stored or ' +
    'logged. zsherlock is an unofficial fork of ShellCheck with zsh support: ' +
    PROJECT_URL +
    ' . Each warning code links to the ShellCheck wiki page that explains it.';
/** Answers stay readable: past this many warnings, the most severe are shown and the rest only counted. */
export const MAX_FINDINGS = 200;
const wiki = (code) => `https://www.shellcheck.net/wiki/SC${code}`;
const REASON_TEXT = {
    busy: 'zsherlock is checking other scripts right now. Try again in a few seconds.',
    timeout: 'The check took longer than 10 seconds and was stopped. Try a shorter script, or split it.',
    failed: 'zsherlock could not check this script. Nothing was stored.',
};
function sourceLine(lines, f) {
    const text = (lines[f.line - 1] ?? '').replace(/\t/g, ' ').trimEnd();
    return text.length > 160 ? `${text.slice(0, 157)}...` : text;
}
export function registerZsherlockTools(server) {
    server.registerTool('check_script', {
        title: 'Check a shell script',
        description: 'Check a zsh, bash, sh, dash, ksh or busybox script for bugs and risky code with zsherlock, a static ' +
            'analysis tool (an unofficial fork of ShellCheck that also understands zsh). Returns each warning with its ' +
            'line and column, its level (error, warning, info, style), its code (for example SC2086) with a link that ' +
            'explains it, and the line it is on. Use it when someone shares a shell script, a shell function or a ' +
            'command line and asks whether it is correct, why it fails, or how to make it safer. The shell comes from ' +
            'the shell argument, else from the script\'s #! line, else bash. The script is never run, and it is not ' +
            'stored.',
        inputSchema: {
            script: z
                .string()
                .min(1)
                .max(MAX_SCRIPT_CHARS)
                .describe(`The script or command to check, up to ${MAX_SCRIPT_CHARS} characters.`),
            shell: z
                .enum(SHELLS)
                .optional()
                .describe("Which shell the script is for. Leave out to use the script's #! line, or bash if it has none."),
            severity: z
                .enum(SEVERITIES)
                .optional()
                .describe('Lowest level to report: error, warning, info or style (the default, which reports everything).'),
        },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, async ({ script, shell, severity }) => {
        const fromShebang = shellFromShebang(script);
        const used = shell ?? fromShebang ?? 'bash';
        const shellSource = shell ? 'given' : fromShebang ? 'shebang' : 'default';
        const level = severity ?? 'style';
        const [r, version] = await Promise.all([runZsherlock(script, used, level), zsherlockVersion()]);
        if (!r.ok) {
            return {
                isError: true,
                content: [{ type: 'text', text: `${REASON_TEXT[r.reason]}\n\n${NOTE}` }],
            };
        }
        const lines = script.split('\n');
        const counts = { error: 0, warning: 0, info: 0, style: 0 };
        for (const f of r.findings)
            counts[f.level] += 1;
        const total = r.findings.length;
        const byLine = (a, b) => a.line - b.line || a.column - b.column;
        // Over the cap, keep the most severe ones (then the earliest), and show those in line order.
        const kept = total > MAX_FINDINGS
            ? r.findings
                .slice()
                .sort((a, b) => SEVERITIES.indexOf(a.level) - SEVERITIES.indexOf(b.level) || byLine(a, b))
                .slice(0, MAX_FINDINGS)
            : r.findings.slice();
        const findings = kept
            .sort(byLine)
            .map((f) => ({
            line: f.line,
            column: f.column,
            end_line: f.endLine,
            end_column: f.endColumn,
            level: f.level,
            code: `SC${f.code}`,
            message: f.message,
            wiki: wiki(f.code),
            source_line: sourceLine(lines, f),
        }));
        const out = [];
        const shellText = shellSource === 'default' ? `${used} (the script has no #! line; pass shell to choose another)` : used;
        out.push(`Checked as ${shellText} with zsherlock${version ? ` ${version}` : ''}.`);
        if (!total) {
            out.push(`No warnings at level ${level} or above.`);
        }
        else {
            out.push(`${total} ${total === 1 ? 'warning' : 'warnings'}: ` +
                SEVERITIES.filter((s) => counts[s]).map((s) => `${counts[s]} ${s}`).join(', ') +
                '.');
            if (total > findings.length) {
                out.push(`Showing ${findings.length} of them, the most severe first; ${total - findings.length} more are not ` +
                    'shown. Fix these, or check again with a higher severity or a shorter part of the script.');
            }
            out.push('');
            for (const f of findings) {
                out.push(`- Line ${f.line}, column ${f.column}: ${f.level} ${f.code}: ${f.message} (${f.wiki})`);
                if (f.source_line)
                    out.push(`  > ${f.source_line}`);
            }
        }
        out.push('', NOTE);
        return {
            content: [{ type: 'text', text: out.join('\n') }],
            structuredContent: {
                shell: used,
                shell_source: shellSource,
                severity: level,
                zsherlock_version: version ?? null,
                counts,
                total,
                shown: findings.length,
                findings,
                project: PROJECT_URL,
                note: NOTE,
            },
        };
    });
}
