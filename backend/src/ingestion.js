import OpenAI from "openai";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { createDatabaseClient } from "./database.js";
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
  }
];

// Disponibile per un uso futuro solo dopo aver ottenuto il permesso scritto
// di Spoonacular alla conservazione dei dati.
export const fetchVeganRecipes = async (limit = INGESTION_LIMIT) => {
  return searchVeganRecipes(limit);
};

export const generateCharacteristicText = async (recipe) => {
  const client = new OpenAI({ apiKey: config.openai.apiKey });
  const ingredients = recipe.extendedIngredients.map((item) => item.original);

  const response = await client.chat.completions.create({
    model: config.openai.model,
    reasoning_effort: "none",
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

  const text = response.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenAI returned an empty characteristic text");
  }

  return text;
};

export const prepareRecipe = async (recipe) => {
  if (recipe.vegan !== true) {
    throw new Error(`Recipe ${recipe.id} is not classified as vegan`);
  }

  const ingredients = recipe.extendedIngredients.map((item) => item.original);

  return {
    id: recipe.id,
    title: recipe.title,
    characteristic_text: await generateCharacteristicText(recipe),
    metadata: {
      ingredients,
      ready_in_minutes: recipe.readyInMinutes,
      servings: recipe.servings,
      vegan: true,
      source: "original-demo"
    }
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

export const runIngestion = async () => {
  const supabase = createDatabaseClient();
  const recipes = sampleRecipes.slice(0, INGESTION_LIMIT);
  const preparedRecipes = [];

  for (const recipe of recipes) {
    preparedRecipes.push(await prepareRecipe(recipe));
  }

  await saveRecipes(supabase, preparedRecipes);
  console.log(`Ingestion completed: ${preparedRecipes.length} demo recipes saved.`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runIngestion().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
