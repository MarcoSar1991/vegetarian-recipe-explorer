import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { createDatabaseClient } from "./database.js";
import { generateEmbedding } from "./embeddings.js";
import { logOpenAIUsage, openaiClient } from "./openaiClient.js";
import { searchVeganRecipes } from "./spoonacular.js";

const INGESTION_LIMIT = 10;

const characteristicPrompt = `
Sei un copywriter specializzato in cucina vegana.
Scrivi una sola frase breve e invitante che descriva la caratteristica principale della ricetta fornita.
Usa soltanto i dati ricevuti, non citare fonti e non aggiungere ingredienti.
Restituisci esclusivamente la frase, senza titoli o elenchi.
`.trim();

// Ricette originali usate perché i termini Spoonacular vietano la persistenza
// di ingredienti, metadati e contenuti derivati senza autorizzazione scritta.
const sampleRecipes = [
  {
    id: -1001,
    title: "Bowl di ceci, spinaci e limone",
    vegan: true,
    readyInMinutes: 25,
    servings: 2,
    extendedIngredients: [
      { original: "240 g di ceci cotti" },
      { original: "150 g di spinaci freschi" },
      { original: "1 limone" },
      { original: "1 cucchiaio di olio extravergine di oliva" }
    ]
  },
  {
    id: -1002,
    title: "Pasta cremosa con piselli e basilico",
    vegan: true,
    readyInMinutes: 20,
    servings: 2,
    extendedIngredients: [
      { original: "180 g di pasta" },
      { original: "150 g di piselli" },
      { original: "10 foglie di basilico" },
      { original: "2 cucchiai di lievito alimentare" }
    ]
  },
  {
    id: -1003,
    title: "Curry di lenticchie rosse e cocco",
    vegan: true,
    readyInMinutes: 35,
    servings: 4,
    extendedIngredients: [
      { original: "250 g di lenticchie rosse" },
      { original: "400 ml di latte di cocco" },
      { original: "2 cucchiaini di curry" },
      { original: "1 cipolla" }
    ]
  },
  {
    id: -1004,
    title: "Tofu croccante con broccoli e sesamo",
    vegan: true,
    readyInMinutes: 30,
    servings: 2,
    extendedIngredients: [
      { original: "250 g di tofu" },
      { original: "300 g di broccoli" },
      { original: "1 cucchiaio di semi di sesamo" },
      { original: "2 cucchiai di salsa di soia" }
    ]
  },
  {
    id: -1005,
    title: "Quinoa con verdure arrosto",
    vegan: true,
    readyInMinutes: 40,
    servings: 3,
    extendedIngredients: [
      { original: "200 g di quinoa" },
      { original: "1 zucchina" },
      { original: "1 peperone rosso" },
      { original: "1 carota" }
    ]
  },
  {
    id: -1006,
    title: "Tacos di fagioli neri e avocado",
    vegan: true,
    readyInMinutes: 20,
    servings: 4,
    extendedIngredients: [
      { original: "8 tortillas di mais" },
      { original: "240 g di fagioli neri cotti" },
      { original: "1 avocado" },
      { original: "1 lime" }
    ]
  },
  {
    id: -1007,
    title: "Vellutata di zucca e zenzero",
    vegan: true,
    readyInMinutes: 35,
    servings: 4,
    extendedIngredients: [
      { original: "600 g di zucca" },
      { original: "1 patata" },
      { original: "10 g di zenzero fresco" },
      { original: "700 ml di brodo vegetale" }
    ]
  },
  {
    id: -1008,
    title: "Tempeh saltato con funghi",
    vegan: true,
    readyInMinutes: 25,
    servings: 2,
    extendedIngredients: [
      { original: "200 g di tempeh" },
      { original: "250 g di funghi" },
      { original: "1 spicchio di aglio" },
      { original: "2 cucchiai di salsa di soia" }
    ]
  },
  {
    id: -1009,
    title: "Cous cous con melanzane e menta",
    vegan: true,
    readyInMinutes: 30,
    servings: 3,
    extendedIngredients: [
      { original: "200 g di cous cous" },
      { original: "1 melanzana" },
      { original: "10 foglie di menta" },
      { original: "1 limone" }
    ]
  },
  {
    id: -1010,
    title: "Porridge freddo ai frutti di bosco",
    vegan: true,
    readyInMinutes: 10,
    servings: 1,
    extendedIngredients: [
      { original: "60 g di fiocchi di avena" },
      { original: "150 ml di bevanda di soia" },
      { original: "100 g di frutti di bosco" },
      { original: "1 cucchiaino di semi di chia" }
    ]
  }
];

export const fetchVeganRecipes = async (limit = INGESTION_LIMIT) => {
  return searchVeganRecipes(limit);
};

export const generateCharacteristicText = async (recipe) => {
  if (!openaiClient) {
    throw new Error("OpenAI is not configured");
  }

  const ingredients = recipe.extendedIngredients.map((item) => item.original);

  const response = await openaiClient.chat.completions.create({
    model: config.openai.model,
    reasoning_effort: "none",
    max_completion_tokens: config.openai.characteristicMaxTokens,
    messages: [
      { role: "system", content: characteristicPrompt },
      {
        role: "user",
        content: JSON.stringify({
          title: recipe.title,
          ingredients,
          readyInMinutes: recipe.readyInMinutes,
          servings: recipe.servings
        })
      }
    ]
  });
  logOpenAIUsage("ingestion-characteristic", response.usage);

  if (response.choices[0]?.finish_reason === "length") {
    throw new Error("OpenAI truncated the characteristic text");
  }

  const text = response.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenAI returned an empty characteristic text");
  }

  return text;
};

export const prepareRecipe = async (recipe, source) => {
  if (recipe.vegan !== true) {
    throw new Error(`Recipe ${recipe.id} is not classified as vegan`);
  }

  const ingredients = recipe.extendedIngredients.map((item) => item.original);
  const characteristicText = await generateCharacteristicText(recipe);

  return {
    id: recipe.id,
    title: recipe.title,
    characteristic_text: characteristicText,
    metadata: {
      ingredients,
      ready_in_minutes: recipe.readyInMinutes,
      servings: recipe.servings,
      vegan: true,
      source
    },
    embedding: await generateEmbedding(characteristicText)
  };
};

export const saveRecipes = async (supabase, recipes) => {
  const { error } = await supabase
    .from("recipes")
    .upsert(recipes, { onConflict: "id" });

  if (error) {
    throw new Error(`Unable to save recipes: ${error.message}`);
  }
};

export const runIngestion = async ({ source = "demo", authorized = false } = {}) => {
  if (!["demo", "spoonacular"].includes(source)) {
    throw new Error("Source must be demo or spoonacular");
  }

  if (source === "spoonacular" && !authorized) {
    throw new Error("Spoonacular ingestion requires written authorization and --authorized");
  }

  const supabase = createDatabaseClient();
  const recipes = source === "spoonacular"
    ? await fetchVeganRecipes(INGESTION_LIMIT)
    : sampleRecipes.slice(0, INGESTION_LIMIT);
  const metadataSource = source === "spoonacular"
    ? "spoonacular-authorized"
    : "original-demo";
  const preparedRecipes = [];

  for (const recipe of recipes) {
    preparedRecipes.push(await prepareRecipe(recipe, metadataSource));
  }

  await saveRecipes(supabase, preparedRecipes);
  console.log(`Ingestion completed: ${preparedRecipes.length} ${metadataSource} recipes saved.`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sourceArgument = process.argv.find((argument) => argument.startsWith("--source="));
  const source = sourceArgument?.split("=")[1] || "demo";
  const authorized = process.argv.includes("--authorized");

  runIngestion({ source, authorized }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
