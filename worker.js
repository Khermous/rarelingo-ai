
const MODEL = "@cf/openai/gpt-oss-20b";

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "https://khermous.github.io",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: HEADERS
  });
}

function extractText(result) {
  if (!result) return "";

  if (typeof result === "string") {
    return result.trim();
  }

  if (result.choices?.[0]?.message?.content) {
    return extractText(result.choices[0].message.content);
  }

  if (typeof result.response === "string" && result.response.trim()) {
    return result.response.trim();
  }

  if (typeof result.output_text === "string" && result.output_text.trim()) {
    return result.output_text.trim();
  }

  if (Array.isArray(result.output)) {
    return result.output
      .filter(item => item.type === "message" || item.type === "output_text")
      .map(item => extractText(item.content ?? item.text ?? ""))
      .filter(Boolean)
      .join("\n")
      .trim();
  }

  if (Array.isArray(result)) {
    return result
      .map(item => extractText(item))
      .filter(Boolean)
      .join("\n")
      .trim();
  }

  if (Array.isArray(result.content)) {
    return result.content
      .map(item => extractText(item.text ?? item))
      .filter(Boolean)
      .join("\n")
      .trim();
  }

  if (typeof result.text === "string") {
    return result.text.trim();
  }

  return "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: HEADERS });
    }
    if (request.method === "GET" && url.pathname === "/test") {
      try {
        const result = await env.AI.run(MODEL, {
          messages: [
            {
              role: "system",
              content: "Translate faithfully into Kabyle (Taqbaylit). Return only the translation."
            },
            {
              role: "user",
              content: "Translate from French to Kabyle: Bonjour, comment vas-tu ?"
            }
          ],
          max_tokens: 1000,
          temperature: 0.2
        });

        const translation = extractText(result);

        return json({
          status: translation ? "success" : "no_translation",
          translation,
          debug: {
            resultType: typeof result,
            resultKeys: result && typeof result === "object" ? Object.keys(result) : [],
            response: result?.response ?? null
          }
        });
      } catch (error) {
        return json({ error: String(error) }, 500);
      }
    }
    if (request.method === "GET" && url.pathname === "/") {
      return json({
        project: "RareLingo AI",
        status: env.AI ? "AI connected" : "AI binding missing",
        model: MODEL
      });
    }

    if (request.method === "POST" && url.pathname === "/translate") {
      if (!env.AI) {
        return json({ error: "Workers AI binding is missing." }, 503);
      }

      try {
        const data = await request.json();
        const { text, source, target } = data;

        if (
          typeof text !== "string" ||
          !text.trim() ||
          typeof source !== "string" ||
          typeof target !== "string"
        ) {
          return json({
            error: "Texte et langues obligatoires."
          }, 400);
        }

        if (text.length > 3000) {
          return json({
            error: "Maximum 3000 caractères."
          }, 400);
        }

        const result = await env.AI.run(MODEL, {
          messages: [
            {
              role: "system",
              content: `You are a professional translator.
Translate faithfully from the source language into the target language.
Preserve meaning, tone and cultural context.
Never invent words or information.
Return only the translation.

When the target language is Kabyle (Taqbaylit):
- Use authentic Kabyle grammar and vocabulary.
- Do not use Tamahaq, Tamasheq or other Amazigh varieties.
- Respect Kabyle verb conjugation, pronouns and sentence structure.
- Use correct Kabyle Latin orthography.
- Reference example: "Bonjour, comment vas-tu ?" = "Azul, amek telliḍ ?"
- Do not produce a translation if you cannot translate reliably.`
            },
            {
              role: "user",
              content: `Translate from ${source} to ${target}:\n\n${text}`
            }
          ],
          max_tokens: 1000,
          temperature: 0.2
        });

        const translation = extractText(result);

        if (!translation) {
  return json({
    error: "The AI model returned no translation.",
    details: "No usable text was found in the model response.",
    debug: {
      resultType: typeof result,
      resultKeys: result && typeof result === "object" ? Object.keys(result) : [],
      choices: result?.choices ?? null,
      responseType: typeof result?.response,
      outputType: Array.isArray(result?.output) ? "array" : typeof result?.output,
      choicesType: Array.isArray(result?.choices) ? "array" : typeof result?.choices
    }
  }, 502);
        }

        return json({
          project: "RareLingo AI",
          status: "success",
          model: MODEL,
          source,
          target,
          translation
        });

      } catch (error) {
        console.error("RareLingo AI error:", error);

        return json({
          error: "AI translation failed.",
          details: String(error)
        }, 500);
      }
    }

    return json({
      error: "Route not found."
    }, 404);
  }
};
