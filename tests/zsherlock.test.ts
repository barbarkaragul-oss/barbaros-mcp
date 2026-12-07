import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { registerZsherlockTools, NOTE, MAX_FINDINGS } from '../src/connectors/zsherlock/tools.js';
import { MAX_SCRIPT_CHARS, ZSHERLOCK_BIN, shellFromShebang } from '../src/connectors/zsherlock/run.js';

describe('shellFromShebang', () => {
  it('reads plain and env shebangs, and ignores what it does not know', () => {
    expect(shellFromShebang('#!/bin/zsh\nprint hi')).toBe('zsh');
    expect(shellFromShebang('#!/usr/bin/env bash\necho hi')).toBe('bash');
    expect(shellFromShebang('#!/usr/bin/env -S zsh -f\n')).toBe('zsh');
    expect(shellFromShebang('#! /bin/sh -e\n')).toBe('sh');
    expect(shellFromShebang('#!/usr/bin/python3\n')).toBeUndefined();
    expect(shellFromShebang('echo hi')).toBeUndefined();
  });
});

// The tool tests need the real binary; on a machine without it they are skipped, not faked.
describe.skipIf(!existsSync(ZSHERLOCK_BIN))('zsherlock MCP tool', () => {
  let client: Client;
  let server: McpServer;

  beforeAll(async () => {
    server = new McpServer({ name: 'zsherlock-test', version: '0.0.0' });
    registerZsherlockTools(server);
    client = new Client({ name: 'test-client', version: '0.0.0' });
    const [c, s] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(s), client.connect(c)]);
  });

  afterAll(async () => {
    await client.close();
    await server.close();
  });

  type Out = {
    shell: string;
    shell_source: string;
    zsherlock_version: string | null;
    counts: Record<string, number>;
    findings: { line: number; code: string; level: string; wiki: string; source_line: string }[];
    note: string;
  };
  const textOf = (r: Awaited<ReturnType<Client['callTool']>>) =>
    (r.content as Array<{ type: string; text: string }>)[0].text;
  const check = async (args: Record<string, unknown>) => {
    const r = await client.callTool({ name: 'check_script', arguments: args });
    return { r, s: r.structuredContent as Out };
  };

  it('offers exactly one tool, marked read-only', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(['check_script']);
    expect(tools[0].annotations?.readOnlyHint).toBe(true);
    expect(tools[0].annotations?.destructiveHint).toBe(false);
  });

  it('an unquoted parameter is fine in zsh but warned about in sh', async () => {
    const zsh = await check({ script: '#!/bin/zsh\nname=$1\nprint -r -- Hello ${(U)name}\n' });
    expect(zsh.s.shell).toBe('zsh');
    expect(zsh.s.shell_source).toBe('shebang');
    expect(zsh.s.findings).toHaveLength(0);

    const sh = await check({ script: '#!/bin/sh\nname=$1\necho Hello $name\n' });
    const sc2086 = sh.s.findings.find((f) => f.code === 'SC2086');
    expect(sc2086).toBeDefined();
    expect(sc2086!.line).toBe(3);
    expect(sc2086!.wiki).toBe('https://www.shellcheck.net/wiki/SC2086');
    expect(sc2086!.source_line).toBe('echo Hello $name');
    expect(sh.s.note).toBe(NOTE);
  });

  it('the shell argument wins over the #! line, and bash is the default', async () => {
    const given = await check({ script: '#!/bin/sh\necho hi\n', shell: 'zsh' });
    expect(given.s.shell).toBe('zsh');
    expect(given.s.shell_source).toBe('given');
    const none = await check({ script: 'echo hi\n' });
    expect(none.s.shell).toBe('bash');
    expect(none.s.shell_source).toBe('default');
  });

  it('severity filters out lower levels', async () => {
    const all = await check({ script: '#!/bin/sh\nname=$1\necho Hello $name\n' });
    const errorsOnly = await check({ script: '#!/bin/sh\nname=$1\necho Hello $name\n', severity: 'error' });
    expect(all.s.findings.length).toBeGreaterThan(0);
    expect(errorsOnly.s.findings.every((f) => f.level === 'error')).toBe(true);
  });

  it('never runs the script', async () => {
    const marker = `/tmp/zsherlock-mcp-must-not-exist-${process.pid}`;
    await check({ script: `#!/bin/sh\ntouch ${marker}\n` });
    expect(existsSync(marker)).toBe(false);
  });

  it('reports its version', async () => {
    const { s } = await check({ script: 'echo hi\n' });
    expect(s.zsherlock_version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it(`shows at most ${MAX_FINDINGS} warnings, the most severe first, and counts the rest`, async () => {
    // one style-level warning per line, plus one error near the end that must not be dropped
    const script = '#!/bin/bash\n' + 'echo `date`\n'.repeat(MAX_FINDINGS + 50) + 'printf "%s\\n" $@\n';
    const { r, s } = await check({ script });
    const out = s as Out & { total: number; shown: number };
    expect(out.total).toBeGreaterThan(MAX_FINDINGS);
    expect(out.shown).toBe(MAX_FINDINGS);
    expect(out.findings).toHaveLength(MAX_FINDINGS);
    expect(out.findings.some((f) => f.level === 'error')).toBe(true);
    const lines = out.findings.map((f) => f.line);
    expect(lines).toEqual([...lines].sort((a, b) => a - b));
    expect(textOf(r)).toMatch(new RegExp(`Showing ${MAX_FINDINGS} of them`));
  });

  it(`rejects scripts longer than ${MAX_SCRIPT_CHARS} characters instead of running them`, async () => {
    const r = await client.callTool({ name: 'check_script', arguments: { script: '#'.repeat(MAX_SCRIPT_CHARS + 1) } });
    expect(r.isError).toBe(true);
  });
});
