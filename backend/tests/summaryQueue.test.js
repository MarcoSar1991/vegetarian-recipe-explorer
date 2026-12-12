import assert from "node:assert/strict";
import { test } from "node:test";
import { createSummaryQueue } from "../src/summaryQueue.js";

test("same conversation is serialized; different conversations can run independently", async () => {
  const started = [];
  let releaseFirst;
  const gate = new Promise((resolve) => { releaseFirst = resolve; });
  let calls = 0;
  const schedule = createSummaryQueue(async (id) => {
    started.push(id);
    if (++calls === 1) await gate;
  });

  const first = schedule("a");
  const second = schedule("a");
  const other = schedule("b");
  await other;
  assert.deepEqual(started, ["a", "b"]);
  releaseFirst();
  await Promise.all([first, second]);
  assert.deepEqual(started, ["a", "b", "a"]);
  await schedule("a");
  assert.deepEqual(started, ["a", "b", "a", "a"]);
});

test("a failed summary is reported and does not block the next update", async () => {
  let calls = 0;
  let errors = 0;
  const schedule = createSummaryQueue(async () => {
    if (++calls === 1) throw new Error("test failure");
  });
  const first = schedule("a", { error: () => { errors++; } });
  const second = schedule("a");
  await Promise.all([first, second]);
  assert.equal(errors, 1);
  assert.equal(calls, 2);
});

test("each queued update retains its own request logger", async () => {
  const seen = [];
  const firstLogger = { info: () => {} };
  const secondLogger = { info: () => {} };
  const schedule = createSummaryQueue(async (id, logger) => {
    seen.push({ id, logger });
  });

  await Promise.all([
    schedule("a", firstLogger),
    schedule("a", secondLogger)
  ]);

  assert.deepEqual(seen, [
    { id: "a", logger: firstLogger },
    { id: "a", logger: secondLogger }
  ]);
});
