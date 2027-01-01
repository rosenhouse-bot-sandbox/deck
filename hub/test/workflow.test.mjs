import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const workflow = read('.github/workflows/site.yaml');
const jobs = [...workflow.matchAll(/^ +- \{ game: (\S+), browser: (\w+)(?:, shard: (\S+))? \}$/gm)].map(
  ([, game, browser, shard]) => ({ game, browser, shard }),
);
const games = readdirSync(root).filter((name) => name !== 'hub' && existsSync(new URL(`${name}/package.json`, root)));

test('every browser test of every game has its jobs, with no shard missing', () => {
  for (const game of games) {
    const { scripts } = JSON.parse(read(`${game}/package.json`));
    for (const [browser, script] of [['chromium', 'e2e'], ['webkit', 'e2e:webkit']]) {
      if (!scripts[script]) continue;
      const shards = jobs.filter((job) => job.game === game && job.browser === browser).map((job) => job.shard);
      const whole = shards.length > 1 ? shards.map((_, i) => `${i + 1}/${shards.length}`) : [undefined];
      assert.deepEqual(shards.sort(), whole, `${game} in ${browser}`);
    }
  }
});

test('each shard job runs its own shard', () => {
  assert.match(workflow, /^ +NODE_OPTIONS: .*format\('--test-shard=\{0\}', matrix\.shard\)/m);
});

test('deploy waits for the browser tests', () => {
  assert.match(workflow, /^ +needs: \[build, e2e\]$/m);
});

test('a failed deploy gets one more try, and the job fails when both fail', () => {
  const [, deployJob] = workflow.split(/^  deploy:$/m);
  const [, first, retry = ''] = deployJob.split(/^ +- /m);
  for (const step of [first, retry]) assert.match(step, /^ *uses: actions\/deploy-pages@/m);
  assert.match(first, /^id: deploy$/m);
  assert.match(first, /^ +continue-on-error: true$/m);
  assert.match(retry, /^if: steps\.deploy\.outcome == 'failure'$/m);
  assert.doesNotMatch(retry, /continue-on-error/);
});
