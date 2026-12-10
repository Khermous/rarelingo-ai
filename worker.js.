const MODEL = "@cf/openai/gpt-oss-20b";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "https://khermous.github.io",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "https://khermous.github.io",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (request.method === "GET" && url.pathname === "/") {
      return json({
        project: "RareLingo AI",
        status: env.AI ? "AI binding detected" : "AI binding missing",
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
          return json({ error: "Texte et langues obligatoires." }, 400);
        }

        if (text.length > 3000) {
          return json({ error: "Maximum 3000 caractères." }, 400);
        }

        const result = await env.AI.run(MODEL, {
          messages: [
            {
              role: "system",
              content: "You are a careful multilingual translation assistant. Translate faithfully, preserve meaning and cultural context. Never invent words. If you cannot translate reliably, say so clearly. Return only the translation."
            },
            {
              role: "user",
              content: `Translate from ${source} to ${target}:\n\n${text}`
            }
          ],
          max_tokens: 700,
          temperature: 0.2
        });

        const translation = result?.response ?? result?.output ?? null;

        if (!translation) {
          return json({
            error: "The AI model returned no translation."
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

    return json({ error: "Route not found." }, 404);
  }
};
