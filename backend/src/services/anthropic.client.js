/**
 * Cliente mínimo de la API de Mensajes de Anthropic con `fetch` nativo (sin dependencias).
 * Reutilizable por el análisis del Dashboard y la predicción del Corte (RF-2, RF-10, RF-11).
 */

const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2026-10-21';

export const AI_ERROR = {
  TIMEOUT: 'AI_TIMEOUT',
  SERVICE: 'AI_SERVICE_ERROR',
  INVALID_RESPONSE: 'AI_INVALID_RESPONSE',
};

export class AiServiceError extends Error {
  constructor(reason, detail) {
    super(detail || reason);
    this.name = 'AiServiceError';
    this.reason = reason;
  }
}

export const requestStructuredMessage = async ({
  apiKey,
  model,
  system,
  prompt,
  schema,
  timeoutMs,
  maxTokens = 4096,
  fetchImpl = fetch,
}) => {
  let body;

  try {
    const response = await fetchImpl(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': API_VERSION,
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system,
        output_config: { effort: 'low', format: { type: 'json_schema', schema } },
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      // Solo estado y tipo/mensaje de error: nunca la clave ni los datos enviados.
      throw new AiServiceError(
        AI_ERROR.SERVICE,
        `HTTP ${response.status} ${failure?.error?.type || ''}: ${failure?.error?.message || ''}`
      );
    }

    body = await response.json();
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AiServiceError(AI_ERROR.TIMEOUT, `Sin respuesta en ${timeoutMs} ms`);
    }
    throw new AiServiceError(AI_ERROR.SERVICE, error?.message);
  }

  if (body?.stop_reason !== 'end_turn') {
    throw new AiServiceError(AI_ERROR.INVALID_RESPONSE, `stop_reason: ${body?.stop_reason}`);
  }

  // La respuesta puede iniciar con bloques de razonamiento: se busca el texto por tipo.
  const text = body.content?.find((block) => block.type === 'text')?.text;

  try {
    return JSON.parse(text);
  } catch {
    throw new AiServiceError(AI_ERROR.INVALID_RESPONSE, 'La respuesta no es JSON válido');
  }
};
