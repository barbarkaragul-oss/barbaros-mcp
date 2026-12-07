import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** The zsherlock binary: the static Linux release archive from GitHub, installed by deploy/DEPLOY.md. */
export const ZSHERLOCK_BIN = process.env.ZSHERLOCK_BIN ?? '/usr/local/bin/zsherlock';

export const SHELLS = ['zsh', 'bash', 'sh', 'dash', 'ksh', 'busybox'] as const;
export type Shell = (typeof SHELLS)[number];

export const SEVERITIES = ['error', 'warning', 'info', 'style'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Hard limits: a check is static analysis of one script, so these are generous for real scripts. */
export const MAX_SCRIPT_CHARS = 30_000;
const TIMEOUT_MS = 10_000;
const MAX_OUTPUT_BYTES = 2_000_000;
/** zsherlock can use a few hundred MB on a large script; never run more than this many at once. */
const MAX_CONCURRENT = 2;

export interface Finding {
  line: number;
  endLine: number;
  column: number;
  endColumn: number;
  level: Severity;
  code: number;
  message: string;
}

export type RunResult =
  | { ok: true; findings: Finding[] }
  | { ok: false; reason: 'busy' | 'timeout' | 'failed' };

let running = 0;

/**
 * Check one script with zsherlock. The script goes to zsherlock's stdin and is never written to disk,
 * never executed and never logged. zsherlock runs without a shell, without the user's rc file
 * (--norc), without following `source` (no -x), in an empty temporary directory, with a minimal
 * environment, and is killed after TIMEOUT_MS.
 */
export async function runZsherlock(script: string, shell: Shell, severity: Severity): Promise<RunResult> {
  if (running >= MAX_CONCURRENT) return { ok: false, reason: 'busy' };
  running += 1;
  const dir = await mkdtemp(path.join(tmpdir(), 'zsherlock-'));
  try {
    return await new Promise<RunResult>((resolve) => {
      const child = spawn(
        ZSHERLOCK_BIN,
        ['--norc', '--format=json1', `--shell=${shell}`, `--severity=${severity}`, '-'],
        { cwd: dir, env: { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8', HOME: dir }, stdio: ['pipe', 'pipe', 'pipe'] }
      );
      const chunks: Buffer[] = [];
      let size = 0;
      let settled = false;
      const done = (r: RunResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(r);
      };
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        done({ ok: false, reason: 'timeout' });
      }, TIMEOUT_MS);

      child.stdout.on('data', (b: Buffer) => {
        size += b.length;
        if (size > MAX_OUTPUT_BYTES) {
          child.kill('SIGKILL');
          done({ ok: false, reason: 'failed' });
          return;
        }
        chunks.push(b);
      });
      child.stderr.resume(); // discard: it could quote the script
      child.on('error', () => done({ ok: false, reason: 'failed' }));
      child.on('close', (code) => {
        // zsherlock, like ShellCheck: 0 = no findings, 1 = findings, anything else = it could not run
        if (code !== 0 && code !== 1) return done({ ok: false, reason: 'failed' });
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString('utf-8')) as { comments?: Finding[] };
          const findings = (parsed.comments ?? []).map((c) => ({
            line: c.line,
            endLine: c.endLine,
            column: c.column,
            endColumn: c.endColumn,
            level: c.level,
            code: c.code,
            message: c.message,
          }));
          done({ ok: true, findings });
        } catch {
          done({ ok: false, reason: 'failed' });
        }
      });
      child.stdin.on('error', () => {}); // zsherlock may exit before reading everything
      child.stdin.end(script, 'utf-8');
    });
  } finally {
    running -= 1;
    await rm(dir, { recursive: true, force: true });
  }
}

/** The shell from a script's first line, if it names one zsherlock knows. */
export function shellFromShebang(script: string): Shell | undefined {
  const first = script.split('\n', 1)[0] ?? '';
  if (!first.startsWith('#!')) return undefined;
  const words = first.slice(2).trim().split(/\s+/);
  let name = words[0]?.split('/').pop();
  if (name === 'env') name = words.slice(1).find((w) => !w.startsWith('-'))?.split('/').pop();
  return (SHELLS as readonly string[]).includes(name ?? '') ? (name as Shell) : undefined;
}

/** zsherlock's own version line, for /healthz and the tool's answer. */
export async function zsherlockVersion(): Promise<string | undefined> {
  return new Promise((resolve) => {
    const child = spawn(ZSHERLOCK_BIN, ['--version'], { env: { PATH: '/usr/bin:/bin' } });
    let out = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve(undefined);
    }, 5_000);
    child.stdout.on('data', (b: Buffer) => (out += b.toString('utf-8')));
    child.on('error', () => {
      clearTimeout(timer);
      resolve(undefined);
    });
    child.on('close', () => {
      clearTimeout(timer);
      // first line: "zsherlock 1.0.0 - shell script analysis tool ..."; "version:" below it is ShellCheck's
      resolve(/^zsherlock\s+(\S+)/m.exec(out)?.[1]);
    });
  });
}
