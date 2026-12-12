import assert from "node:assert/strict";
import { test } from "node:test";

process.env.SPOONACULAR_API_KEY = "test-key";
const { searchRecipes, getRecipeDetails } = await import("../src/spoonacular.js");
const { config } = await import("../src/config.js");

const recipe = {
  id: 123, title: "Test recipe", image: "https://example.com/image.jpg",
  readyInMinutes: 20, servings: 2, summary: "Test summary", unused: true,
  extendedIngredients: [{ id: 1, original: "100 g tofu", unused: true }],
  analyzedInstructions: [{ name: "", steps: [{ number: 1, step: "Cook tofu", unused: true }] }]
};
const card = { id: recipe.id, title: recipe.title, image: recipe.image };

test("search filters payload and caches for five minutes", async (t) => {
  let calls = 0;
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ results: [recipe] });
  });
  assert.deepEqual(await searchRecipes("tofu"), [card]);
  assert.deepEqual(await searchRecipes("tofu"), [card]);
  assert.equal(calls, 1);
  now += 5 * 60 * 1000;
  assert.deepEqual(await searchRecipes("tofu"), [card]);
  assert.equal(calls, 2);
});

test("details filter nested fields and are not cached", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json(recipe);
  });
  const expected = {
    ...card, readyInMinutes: 20, servings: 2, summary: "Test summary",
    extendedIngredients: [{ id: 1, original: "100 g tofu" }],
    analyzedInstructions: [{ steps: [{ number: 1, step: "Cook tofu" }] }]
  };
  assert.deepEqual(await getRecipeDetails(123), expected);
  assert.deepEqual(await getRecipeDetails(123), expected);
  assert.equal(calls, 2);
});

test("provider status codes are mapped correctly", async (t) => {
  for (const [upstream, expected] of [[404, 404], [402, 429], [429, 429], [401, 502], [403, 502], [500, 502]]) {
    const mock = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: upstream }));
    await assert.rejects(getRecipeDetails(123), { statusCode: expected });
    mock.mock.restore();
  }
});

test("failed searches are not cached", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(null, { status: 500 });
  });
  await assert.rejects(searchRecipes("failed-query"), { statusCode: 502 });
  await assert.rejects(searchRecipes("failed-query"), { statusCode: 502 });
  assert.equal(calls, 2);
});

test("timeout is mapped to 504", async (t) => {
  const original = config.spoonacular.timeoutMs;
  config.spoonacular.timeoutMs = 5;
  try {
    t.mock.method(globalThis, "fetch", async (_url, { signal }) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      signal.throwIfAborted();
    });
    await assert.rejects(getRecipeDetails(123), { statusCode: 504 });
  } finally {
    config.spoonacular.timeoutMs = original;
  }
});
