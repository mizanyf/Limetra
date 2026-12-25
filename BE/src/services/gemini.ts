export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_TIMEOUT_MS = 7000;

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY?.trim());
}

export function getGeminiModel(): string {
  const raw = (process.env.LLM_MODEL || DEFAULT_GEMINI_MODEL).trim();
  return raw.replace(/^models\//, "") || DEFAULT_GEMINI_MODEL;
}

/** Label model yang benar-benar aktif untuk ditampilkan di ops status. */
export function getActiveModelLabel(): string {
  return isGeminiConfigured() ? getGeminiModel() : "deterministic-rule-engine";
}

export interface GeminiGenerateOptions {
  prompt: string;
  systemInstruction?: string;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export interface GeminiGenerateResult {
  text: string;
  model: string;
}

/**
 * Panggil Gemini generateContent secara aman. Mengembalikan null jika key
 * kosong, timeout, error jaringan, atau respons tidak berisi teks.
 */
export async function generateGeminiText(
  options: GeminiGenerateOptions
): Promise<GeminiGenerateResult | null> {
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) return null;

  const model = getGeminiModel();
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  );

  try {
    const res = await fetch(
      `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          ...(options.systemInstruction
            ? { systemInstruction: { parts: [{ text: options.systemInstruction }] } }
            : {}),
          contents: [
            {
              role: "user",
              parts: [{ text: options.prompt }],
            },
          ],
          generationConfig: {
            temperature: options.temperature ?? 0.4,
            maxOutputTokens: options.maxOutputTokens ?? 160,
          },
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn(
        `Gemini API error (${res.status}) untuk model ${model}: ${errText.slice(0, 200)}`
      );
      return null;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      promptFeedback?: { blockReason?: string };
    };

    const text = (data.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text || "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (!text) {
      console.warn(
        `Gemini tidak mengembalikan teks untuk model ${model}${
          data.promptFeedback?.blockReason
            ? ` (blocked: ${data.promptFeedback.blockReason})`
            : ""
        }.`
      );
      return null;
    }

    return { text, model };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`Permintaan Gemini gagal untuk model ${model}: ${message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
