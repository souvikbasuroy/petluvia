const AI_AGENT_URL = process.env.AI_AGENT_SERVICE_URL || 'http://127.0.0.1:8011';

type AiModelName = 'image' | 'writer' | 'proofreader' | 'translator';
type AgentStatus = { model: string; state: string; download: string };

class AiAgentService {
  async status(): Promise<Record<AiModelName, AgentStatus>> {
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
    let workerReady = false;
    if (configured) {
      try {
        const response = await fetch(`${AI_AGENT_URL}/health`, { signal: AbortSignal.timeout(1500) });
        workerReady = response.ok;
      } catch { workerReady = false; }
    }
    const state = !configured ? 'unconfigured' : workerReady ? 'ready' : 'unavailable';
    return Object.fromEntries((['image', 'writer', 'proofreader', 'translator'] as AiModelName[]).map(name => [name, {
      model: `CrewAI ${name} agent → ${model}`,
      state,
      download: 'Independent CrewAI task; hosted Gemini model; no model download',
    }])) as Record<AiModelName, AgentStatus>;
  }

  private async request(path: string, body: unknown, isImage = false): Promise<Record<string, unknown>> {
    const response = isImage
      ? await fetch(`${AI_AGENT_URL}${path}`, { method: 'POST', body: body as FormData, signal: AbortSignal.timeout(90_000) })
      : await fetch(`${AI_AGENT_URL}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(90_000) });
    const payload = await response.json() as { success?: boolean; data?: Record<string, unknown>; error?: string; detail?: string };
    if (!response.ok || !payload.success || !payload.data) throw new Error(payload.error || payload.detail || `CrewAI agent service returned ${response.status}`);
    return payload.data;
  }

  async analyzeImage(buffer: Buffer, mimeType: string): Promise<Record<string, unknown>> {
    const form = new FormData();
    form.append('image', new Blob([new Uint8Array(buffer)], { type: mimeType }), 'pet-image');
    return this.request('/analyze-image', form, true);
  }
  async writeDescription(current: string, context = ''): Promise<string> { return String((await this.request('/write', { current, context })).description || ''); }
  async proofread(text: string): Promise<string> { return String((await this.request('/proofread', { text })).corrected || ''); }
  async translate(text: string, sourceLanguage: string, targetLanguage: string): Promise<string> { return String((await this.request('/translate', { text, sourceLanguage, targetLanguage })).translated || ''); }
}

export const aiModelService = new AiAgentService();
