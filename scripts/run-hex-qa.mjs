import { spawn } from 'node:child_process';
import { mkdir, open, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { hexFixtures } from './playwright/hex-fixtures.mjs';
import { runHexQa } from './playwright/hex-qa-flow.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const artifactDirectory = resolve(repositoryRoot, 'output/playwright/hex-qa');
const cli = resolve(repositoryRoot, 'scripts/playwright-cli.sh');
const baseUrl = 'http://127.0.0.1:5173';
const session = `hex-qa-${process.pid}`;
const viteLogPath = resolve(artifactDirectory, 'vite.log');
const cliLogPath = resolve(artifactDirectory, 'playwright-cli.log');
const summaryPath = resolve(artifactDirectory, 'summary.json');

await rm(artifactDirectory, { recursive: true, force: true });
await mkdir(artifactDirectory, { recursive: true });

function run(command, args, { capture = false, allowFailure = false } = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: repositoryRoot,
      env: { ...process.env, CI: process.env.CI ?? '1' },
      stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => (stdout += chunk));
    child.stderr?.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0 || allowFailure) resolvePromise({ code, stdout, stderr });
      else reject(new Error(`${command} exited with ${code}\n${stdout}${stderr}`));
    });
  });
}

async function waitForServer(processHandle) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (processHandle.exitCode !== null) throw new Error('Vite exited before becoming ready');
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
        if (processHandle.exitCode !== null) throw new Error('Vite failed to claim port 5173');
        return;
      }
    } catch {
      // The next bounded poll retries while Vite starts.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 200));
  }
  throw new Error(`Vite did not become ready at ${baseUrl}`);
}

async function inspectQaServer() {
  try {
    const indexResponse = await fetch(baseUrl);
    if (!indexResponse.ok) return 'occupied';
    const hexResponse = await fetch(`${baseUrl}/src/games/hex/Game.js`);
    if (!hexResponse.ok) return 'occupied';
    const [index, hexModel] = await Promise.all([indexResponse.text(), hexResponse.text()]);
    return index.includes('/src/main.js') && hexModel.includes('class HexGame')
      ? 'compatible'
      : 'occupied';
  } catch {
    return 'unavailable';
  }
}

const viteLog = await open(viteLogPath, 'w');
let vite;

try {
  await run('bash', [cli, 'install-browser', 'chromium', '--no-shell']);

  const qaServer = await inspectQaServer();
  if (qaServer === 'compatible') {
    await viteLog.write('Reused compatible Vite server already running on port 5173.\n');
  } else if (qaServer === 'occupied') {
    throw new Error('Port 5173 is occupied by an incompatible server');
  } else {
    vite = spawn('npm', ['run', 'dev:qa'], {
      cwd: repositoryRoot,
      env: { ...process.env, CI: process.env.CI ?? '1' },
      stdio: ['ignore', viteLog.fd, viteLog.fd],
    });
    await waitForServer(vite);
  }

  const openResult = await run(
    'bash',
    [cli, '--session', session, 'open', baseUrl, '--browser', 'chromium'],
    { capture: true },
  );

  const flowSource = `async (page) => {
    const fixtures = ${JSON.stringify(hexFixtures)};
    const run = ${runHexQa.toString()};
    return run(page, fixtures, ${JSON.stringify(baseUrl)}, ${JSON.stringify(artifactDirectory)});
  }`;
  const flowResult = await run(
    'bash',
    [cli, '--session', session, '--raw', 'run-code', flowSource],
    { capture: true },
  );
  await writeFile(
    cliLogPath,
    `${openResult.stdout}${openResult.stderr}${flowResult.stderr}`,
    'utf8',
  );
  const summary = JSON.parse(flowResult.stdout.trim());
  await writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');

  console.log(
    `Hex browser QA passed: ${summary.assertions} assertions across ${summary.flows.length} flows.`,
  );
  for (const flow of summary.flows) console.log(`- ${flow.flow}: ${flow.assertions}`);
  console.log(`Artifacts: ${artifactDirectory}`);
} catch (error) {
  const existingLog = await readFile(cliLogPath, 'utf8').catch(() => '');
  await writeFile(cliLogPath, `${existingLog}${error.stack ?? error}\n`, 'utf8');
  console.error(error.stack ?? error);
  console.error(`Hex browser QA failed. See ${cliLogPath}`);
  process.exitCode = 1;
} finally {
  await run('bash', [cli, '--session', session, 'close'], {
    capture: true,
    allowFailure: true,
  }).catch(() => {});
  if (vite && vite.exitCode === null) {
    vite.kill('SIGTERM');
    await new Promise((resolvePromise) => vite.once('exit', resolvePromise));
  }
  await viteLog.close();
}
