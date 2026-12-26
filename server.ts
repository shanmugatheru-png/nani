import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

type ProviderId =
  | 'gemini'
  | 'openai'
  | 'groq'
  | 'cerebras'
  | 'deepseek'
  | 'mistral'
  | 'openrouter'
  | 'huggingface';

interface ProviderDef {
  id: ProviderId;
  name: string;
  tier: string;
  envVar: string;
  endpoint?: string;
  defaultModel: string;
  models: string[];
  description: string;
}

const PROVIDER_ORDER: ProviderId[] = [
  'gemini',
  'openai',
  'groq',
  'cerebras',
  'deepseek',
  'mistral',
  'openrouter',
  'huggingface',
];

const PROVIDERS: Record<ProviderId, ProviderDef> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    tier: 'Series 01 · Primary',
    envVar: 'GEMINI_API_KEY',
    defaultModel: 'gemini-3.5-flash-lite',
    models: ['gemini-3.5-flash-lite', 'gemini-helium'],
    description: 'Primary engine in series. Flash Lite is tuned for very fast, low-cost generation.',
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (ChatGPT)',
    tier: 'Series 02 · First backup',
    envVar: 'OPENAI_API_KEY',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4.1-mini'],
    description: 'First failover if Google Gemini hits a rate limit or quota.',
  },
  groq: {
    id: 'groq',
    name: 'Groq Cloud',
    tier: 'Series 03 · Free tier',
    envVar: 'GROQ_API_KEY',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.1-8b-instant',
    models: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile'],
    description: 'Extremely fast inference with a generous free developer tier.',
  },
  cerebras: {
    id: 'cerebras',
    name: 'Cerebras',
    tier: 'Series 04 · Free tier',
    envVar: 'CEREBRAS_API_KEY',
    endpoint: 'https://api.cerebras.ai/v1/chat/completions',
    defaultModel: 'llama3.1-8b',
    models: ['llama3.1-8b', 'llama-3.3-70b'],
    description: 'Wafer-scale inference delivering sub-second responses at very low cost.',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    tier: 'Series 05 · Very low cost',
    envVar: 'DEEPSEEK_API_KEY',
    endpoint: 'https://api.deepseek.com/chat/completions',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat'],
    description: 'Budget-friendly API well suited for structured JSON extraction and rewriting.',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    tier: 'Series 06 · Free EU API',
    envVar: 'MISTRAL_API_KEY',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    defaultModel: 'mistral-small-latest',
    models: ['mistral-small-latest', 'open-mistral-nemo'],
    description: 'European AI provider with strong German language fluency and low latency.',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    tier: 'Series 07 · Free models',
    envVar: 'OPENROUTER_API_KEY',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    models: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-3-27b-it:free'],
    description: 'Single gateway for zero-cost community models and paid fallbacks.',
  },
  huggingface: {
    id: 'huggingface',
    name: 'Hugging Face',
    tier: 'Series 08 · Free tier',
    envVar: 'HF_API_KEY',
    endpoint: 'https://router.huggingface.co/v1/chat/completions',
    defaultModel: 'meta-llama/Llama-3.1-8B-Instruct',
    models: ['meta-llama/Llama-3.1-8B-Instruct', 'Qwen/Qwen2.5-7B-Instruct'],
    description: 'Open-weight model inference through the Hugging Face Router API.',
  },
};

function getEnvKey(envVar: string): string | null {
  const val = process.env[envVar];
  if (!val || val === 'MY_GEMINI_API_KEY' || val.trim() === '') return null;
  return val.trim();
}

function resolveProvider(raw?: unknown): ProviderDef {
  if (typeof raw === 'string' && raw in PROVIDERS) {
    return PROVIDERS[raw as ProviderId];
  }
  return PROVIDERS.gemini;
}

function resolveModel(provider: ProviderDef, raw?: unknown): string {
  if (typeof raw === 'string' && provider.models.includes(raw.trim())) {
    return raw.trim();
  }
  return provider.defaultModel;
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim()) as Record<string, unknown>;
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('The AI provider returned text that could not be parsed as valid JSON.');
  }
}

async function runStructuredPrompt(params: {
  provider: ProviderDef;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  jsonSchema?: Record<string, unknown>;
  fastMode?: boolean;
}): Promise<{ data: Record<string, unknown>; rawText: string }> {
  const { provider, model, systemInstruction, userPrompt, jsonSchema, fastMode = false } = params;
  const apiKey = getEnvKey(provider.envVar);
  if (!apiKey) {
    throw new Error(
      `${provider.name} is not configured yet. Add ${provider.envVar} in Settings > Secrets, or switch to Google Gemini.`
    );
  }

  if (provider.id === 'gemini') {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const interaction = await ai.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: userPrompt,
      store: false,
      generation_config: {
        thinking_level: fastMode ? 'minimal' : 'low',
      },
      ...(jsonSchema
        ? {
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: jsonSchema,
            },
          }
        : {}),
    });
    const rawText = (interaction.output_text || '').trim();
    const data = jsonSchema ? extractJsonObject(rawText) : { text: rawText };
    return { data, rawText };
  }

  // OpenAI-compatible chat completions endpoint (OpenAI, Groq, Cerebras, DeepSeek, Mistral, OpenRouter, Hugging Face)
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
  if (provider.id === 'openrouter') {
    headers['HTTP-Referer'] = process.env.APP_URL || 'http://localhost:3000';
    headers['X-Title'] = 'CV Studio Lab';
  }

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemInstruction },
      { role: 'user', content: userPrompt },
    ],
  };

  if (jsonSchema && (provider.id === 'openai' || provider.id === 'groq' || provider.id === 'deepseek' || provider.id === 'mistral' || provider.id === 'cerebras')) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(provider.endpoint!, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: { message?: string } | string;
    choices?: Array<{ message?: { content?: string } }>;
  };

  if (!response.ok) {
    const detail =
      typeof payload.error === 'string'
        ? payload.error
        : payload.error?.message || `HTTP ${response.status}`;
    throw new Error(`${provider.name} error: ${detail}`);
  }

  const rawText = (payload.choices?.[0]?.message?.content || '').trim();
  const data = jsonSchema ? extractJsonObject(rawText) : { text: rawText };
  return { data, rawText };
}

/**
 * Electrical-series failover chain:
 * Starts with the requested provider (default: Google Gemini), then automatically steps
 * through OpenAI (ChatGPT) -> Groq -> Cerebras -> DeepSeek ->
 * Mistral -> OpenRouter -> Hugging Face whenever a configured provider fails or hits quota.
 */
async function runWithSeriesFallback(params: {
  preferredProvider: ProviderDef;
  preferredModel: string;
  systemInstruction: string;
  userPrompt: string;
  jsonSchema?: Record<string, unknown>;
  fastMode?: boolean;
}): Promise<{
  data: Record<string, unknown>;
  rawText: string;
  usedProvider: ProviderDef;
  usedModel: string;
  failoverNote: string | null;
}> {
  const orderedIds: ProviderId[] = [
    params.preferredProvider.id,
    ...PROVIDER_ORDER.filter((id) => id !== params.preferredProvider.id),
  ];

  const failures: string[] = [];

  for (let i = 0; i < orderedIds.length; i++) {
    const candidate = PROVIDERS[orderedIds[i]];
    if (!getEnvKey(candidate.envVar)) {
      if (i === 0) failures.push(`${candidate.name} (secret not set)`);
      continue;
    }
    const candidateModel =
      i === 0 ? resolveModel(candidate, params.preferredModel) : candidate.defaultModel;
    try {
      const result = await runStructuredPrompt({
        provider: candidate,
        model: candidateModel,
        systemInstruction: params.systemInstruction,
        userPrompt: params.userPrompt,
        jsonSchema: params.jsonSchema,
        fastMode: params.fastMode,
      });
      const failoverNote =
        failures.length > 0
          ? `${failures.join(' -> ')} failed; switched automatically to ${candidate.name} (${candidateModel}).`
          : null;
      return {
        ...result,
        usedProvider: candidate,
        usedModel: candidateModel,
        failoverNote,
      };
    } catch (err) {
      failures.push(`${candidate.name}: ${formatError(err)}`);
    }
  }

  throw new Error(
    failures.length > 0
      ? `All configured providers in series failed. ${failures.join(' | ')}`
      : 'No AI provider secrets are configured in Settings > Secrets.'
  );
}

function isSafeExternalUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Please enter a valid URL starting with https:// or http://.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Only http and https URLs are supported.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host) ||
    /^169\.254\.\d+\.\d+$/.test(host)
  ) {
    return { ok: false, reason: 'Private or local network URLs cannot be fetched.' };
  }
  return { ok: true, url: parsed };
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|br|section|article)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

function formatError(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message;
    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
      return 'Invalid or unauthorized API key. Please verify the secret in Settings > Secrets.';
    }
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return 'API quota exceeded for this provider. Try another configured provider or wait before retrying.';
    }
    return msg;
  }
  return 'Unexpected server error.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiStatus: Record<string, boolean> = {};
    for (const p of Object.values(PROVIDERS)) {
      aiStatus[p.id] = Boolean(getEnvKey(p.envVar));
    }
    res.json({
      ok: true,
      defaultProvider: 'gemini',
      model: PROVIDERS.gemini.defaultModel,
      ai: aiStatus,
    });
  });

  app.get('/api/providers', (_req: Request, res: Response) => {
    const list = PROVIDER_ORDER.map((id, index) => {
      const p = PROVIDERS[id];
      return {
        id: p.id,
        order: index + 1,
        name: p.name,
        tier: p.tier,
        envVar: p.envVar,
        configured: Boolean(getEnvKey(p.envVar)),
        defaultModel: p.defaultModel,
        models: p.models,
        description: p.description,
      };
    });
    res.json({ ok: true, providers: list });
  });

  app.post('/api/ai-test', async (req: Request, res: Response) => {
    const provider = resolveProvider(req.body?.provider);
    const model = resolveModel(provider, req.body?.model);
    const start = Date.now();
    try {
      const result = await runStructuredPrompt({
        provider,
        model,
        systemInstruction: 'Reply concisely.',
        userPrompt: 'Respond with exactly: OK',
        fastMode: true,
      });
      const latencyMs = Date.now() - start;
      res.json({
        ok: true,
        provider: provider.id,
        providerName: provider.name,
        model,
        latencyMs,
        reply: result.rawText.slice(0, 60),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatError(err) });
    }
  });

  app.post('/api/fetch-job', async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const provider = resolveProvider(req.body?.provider);
    const model = resolveModel(provider, req.body?.model);

    if (!rawUrl) {
      res.status(400).json({ ok: false, error: 'Please paste a job posting URL.' });
      return;
    }

    const check = isSafeExternalUrl(rawUrl);
    if (!check.ok) {
      res.status(400).json({ ok: false, error: check.reason });
      return;
    }

    let pageText = '';
    let pageTitle = '';
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 11000);
      const response = await fetch(check.url.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9,de;q=0.8',
        },
        redirect: 'follow',
      });
      clearTimeout(timeout);
      if (!response.ok) {
        res.status(502).json({
          ok: false,
          error: `The career site returned HTTP ${response.status}. Some portals block automated access.`,
        });
        return;
      }
      const html = await response.text();
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      pageTitle = titleMatch ? htmlToPlainText(titleMatch[1]).slice(0, 200) : '';
      pageText = htmlToPlainText(html).slice(0, 18000);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'The career site timed out before responding.'
          : 'Could not reach that URL automatically.';
      res.status(502).json({ ok: false, error: message });
      return;
    }

    if (pageText.length < 80) {
      res.status(422).json({
        ok: false,
        error: 'The page contained very little readable text (it may require JavaScript login).',
      });
      return;
    }

    try {
      const schema = {
        type: 'object',
        properties: {
          company: { type: 'string', description: 'Employer or company name.' },
          role: { type: 'string', description: 'Exact job title.' },
          location: { type: 'string', description: 'Job location, city, and country if listed.' },
          phone: { type: 'string', description: 'Recruiter or company phone if listed.' },
          website: { type: 'string', description: 'Company homepage URL.' },
          careerLink: { type: 'string', description: 'Direct job listing URL.' },
          description: { type: 'string', description: 'Clean job description with requirements and tasks.' },
          extractionNote: { type: 'string', description: 'Brief note if anything appeared incomplete.' },
        },
        required: ['company', 'role', 'location', 'phone', 'website', 'careerLink', 'description', 'extractionNote'],
      };

      const { data, usedProvider, failoverNote } = await runWithSeriesFallback({
        preferredProvider: provider,
        preferredModel: model,
        systemInstruction:
          'You extract structured job posting information from raw webpage text. Return ONLY a valid JSON object matching the requested fields. Keep only factual information from the source text, leaving missing fields as empty strings. Clean the description to keep responsibilities, qualifications, and company overview without cookie banners or navigation menus.',
        userPrompt: `Source URL: ${check.url.toString()}\nPage title: ${pageTitle}\nReturn JSON with keys: company, role, location, phone, website, careerLink, description, extractionNote.\n\nExtracted page text:\n${pageText}`,
        jsonSchema: schema,
      });

      const parsed = data as Record<string, string>;
      if (!parsed.careerLink) parsed.careerLink = check.url.toString();
      if (!parsed.website) parsed.website = `${check.url.protocol}//${check.url.hostname}`;
      res.json({ ok: true, provider: usedProvider.name, failoverNote, data: parsed });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatError(err) });
    }
  });

  app.post('/api/generate-documents', async (req: Request, res: Response) => {
    const provider = resolveProvider(req.body?.provider);
    const model = resolveModel(provider, req.body?.model);
    const language: 'de' | 'en' = req.body?.language === 'de' ? 'de' : 'en';
    const job = req.body?.job || {};
    const profile = req.body?.profile || {};
    const keywords = Array.isArray(req.body?.keywords)
      ? req.body.keywords.filter((k: unknown) => typeof k === 'string')
      : [];

    const company = typeof job.company === 'string' ? job.company.trim() : '';
    const role = typeof job.role === 'string' ? job.role.trim() : '';
    const description = typeof job.description === 'string' ? job.description.trim() : '';

    if (!company && !role && description.length < 30) {
      res.status(400).json({
        ok: false,
        error: 'Please provide at least a company name, job title, or job description before generating.',
      });
      return;
    }

    const isGerman = language === 'de';
    const langName = isGerman ? 'German' : 'English';
    const cvKey = isGerman ? 'deCV' : 'enCV';
    const clKey = isGerman ? 'deCoverLetter' : 'enCoverLetter';
    const headingGuide = isGerman
      ? 'KURZPROFIL, BERUFSERFAHRUNG, AUSBILDUNG, FACHKENNTNISSE, SPRACHEN'
      : 'PROFESSIONAL PROFILE, PROFESSIONAL EXPERIENCE, EDUCATION, KNOWLEDGE & SKILLS, LANGUAGES';

    const schema = {
      type: 'object',
      properties: {
        cv: { type: 'string', description: `Tailored ${langName} CV in clean plain text.` },
        coverLetter: { type: 'string', description: `Tailored ${langName} cover letter (300-350 words).` },
        cvPlacements: {
          type: 'array',
          description: 'Exact places where job keywords were naturally woven into extended CV sentences.',
          items: {
            type: 'object',
            properties: {
              keyword: { type: 'string' },
              section: { type: 'string' },
              excerpt: { type: 'string' },
            },
            required: ['keyword', 'section', 'excerpt'],
          },
        },
        letterPlacements: {
          type: 'array',
          description: 'Exact places where job keywords were naturally woven into extended cover letter sentences.',
          items: {
            type: 'object',
            properties: {
              keyword: { type: 'string' },
              section: { type: 'string' },
              excerpt: { type: 'string' },
            },
            required: ['keyword', 'section', 'excerpt'],
          },
        },
      },
      required: ['cv', 'coverLetter', 'cvPlacements', 'letterPlacements'],
    };

    const masterDossier = [
      'PERMANENT UPLOADED MASTER RESUME REFERENCE (always cross-check and pull the most relevant real facts):',
      '- Name: Shanmuga Srinivas Theru | Ingolstadt, Germany | +49 176 75719808 | Shanmuga.theru@gmail.com | linkedin.com/in/theru-shanmuga-srinivas-538924161/',
      '- Tagline: Expert in Polymer & Elastomer | Warehouse Material Planner (Materials & Production Engineer)',
      '- SCA Logistics & Fulfillment GmbH (Ingolstadt, Germany) — KEEP AS TWO SEPARATE POSITIONS (started Apr 2024, 2 months after Jan 2024 Master Thesis):',
      '  1) Working Student — Technical Material Planning & Warehouse Operations (Apr 2024–Present): AutoStore warehouse ops, picking, packing, material handling, planning & monitoring timely material availability, process planning per priorities.',
      '  2) Working Student — Engineering Material Planning & Operations – AutoStore (Apr 2024–Present, separate position): inbound & outbound material planning, bookings, shipping, stock movements, identifying bottlenecks & process deviations, coordinating a ~25-person operational team for smooth shift execution.',
      '- J.M. Voith Composites GmbH (Munich, Germany) — Master Thesis (Aug 2023–Jan 2024): Development of thermoplastic & composite materials for Type IV cryo-compressed hydrogen (CcH2) tanks. PA6 liner compatibility with CFRP wraps under cyclic mechanical/compressive loading; nonlinear structural ANSYS FEA models for strain fields & thermal mismatch stresses; ISO 527 tensile, ISO 604 compression, 4-point bending, DSC, TGA moisture analysis.',
      '- Karlsruhe Institute of Technology (KIT) / Voith HySTech (Karlsruhe, Germany) — Individual Cryogenic Testing Cooperation for Master Thesis (Aug 2023–Jan 2024, Reference Letter Available): Cryogenic material tests, thermal cycle protocols between 77 K (LN2) and 293 K, deep cryogenic mechanical fatigue under loaded/unloaded conditions, quantifying microcracking onset, embrittlement thresholds, matrix degradation mechanisms.',
      '- TE Connectivity GmbH (Raychem) (Munich, Germany) — Co-op Intern (Oct 2022–Jul 2023): Thermoplastic & Elastomer Material/Product Development Engineer. EPDM, PA6, TPU for switching connections, heat-shrink & cold-shrink cables; mechanical, DSC/TGA, electrical, rheological & 300-hour thermal endurance tests at 60–150 °C; polymer/rubber material exchange projects under tight deadlines.',
      '- Profine GmbH (Pirmasens, Germany) — Part-Time Quality Assurance Specialist (Apr 2022–Feb 2023): Inspected extruded PVC window profiles for quality, dimensional & surface standards; checked visible defects; monitored extrusion process parameters.',
      '- Movelton Industries Pvt. Ltd. (Hyderabad, India) — Material & Product Development Engineer (Nov 2019–Sep 2020): Material evaluation & selection for engineering applications; 3D modelling in CATIA V5 & SolidWorks, layer-by-layer 3D print slicing/preparation, thermal testing & mechanical analysis of materials and printed samples.',
      '- Education:',
      '  * M.Sc. Refining Polymers and Composites — Hochschule Kaiserslautern (Germany) — STRICTLY "Present" ONLY. Project 1: multi-layer self-healing polymer matrix using Vascular Self-Healing Tech. Project 2: comparative mechanical analysis of dual-extruded TPU and polycarbonate (PC) components.',
      '  * B.Tech. Mechanical Engineering — Jawaharlal Nehru Technological University (India) — 2015–2019. Thesis: kinematic design of a dual-nozzle FDM additive manufacturing system mounted on an industrial robot arm.',
      '- Core Tools & Standards: ISO 527, ISO 604, 4-point bending, DSC, TGA, DMA, rheology, LN2 (77 K), LHe (liquid helium), 300-h thermal endurance, permeation, ANSYS Workbench, SolidWorks, CATIA V5, AutoCAD, AutoStore, SWISSLOG, SAP MM, PVC & dual extrusion, FDM.',
      '- Languages: English C1 | German A2 (learning B1) | Telugu native.',
    ].join('\n');

    const userPrompt = [
      `Generate ONLY the ${langName} CV and ${langName} cover letter tailored strictly to the target job below.`,
      'Return valid JSON with keys: cv, coverLetter, cvPlacements, letterPlacements.',
      '',
      'CRITICAL KEYWORD WEAVING & INDUSTRY RESEARCH RULE:',
      '- Extract the most important truthful keywords from the job description and matched keywords list.',
      '- Combine the candidate master profile with real, accurate domain knowledge for the target company and industry (e.g. relevant standards, material behavior, process quality, cross-team manufacturing realities) so the CV and letter read like they were researched specifically for this employer.',
      '- Never invent fake employers, degrees, certifications, or employment dates — only deepen the explanation of real experience and accurate technical context.',
      '- Naturally weave each relevant keyword into extended, believable, role-specific sentences (do NOT dump raw keyword lists).',
      '- Record EVERY woven keyword in cvPlacements and letterPlacements with { keyword, section, excerpt } where excerpt is the exact sentence or bullet from your generated document containing that keyword.',
      '',
      'MANDATORY PROFILE RULES:',
      isGerman
        ? '0. STRICT GERMAN LANGUAGE RULE: Write EVERY SINGLE SENTENCE, summary, job title description, bullet point, education detail, and cover letter paragraph strictly in natural, idiomatic German (Deutsch). Translate ALL English text from the master profile and job posting into German! Keep only proper nouns (company names, university names), technical standards/acronyms (PA6, CFRP, PVC, EPDM, TPU, ISO 527, DSC, TGA, ANSYS, SAP MM, AutoStore, LN2, LHe), and "Present" for Hochschule Kaiserslautern.'
        : '0. STRICT ENGLISH LANGUAGE RULE: Write EVERY SINGLE SENTENCE, summary, job description, bullet point, education detail, and cover letter paragraph strictly in crisp, natural English.',
      '1. Never invent employers, degrees, dates, or certifications not present in the master profile or permanent dossier below.',
      '2. Show Hochschule Kaiserslautern date strictly as "Present" only (no start or end year).',
      '3. Keep the two SCA Logistics & Fulfillment GmbH positions strictly separate under one employer, both starting Apr 2024 (2 months after the Jan 2024 Master Thesis).',
      '4. Keep J.M. Voith Composites GmbH (Master Thesis) and Karlsruhe Institute of Technology (KIT) / Voith HySTech (cryogenic Master Thesis testing, reference letter available) as separate individual entries. Include Profine GmbH and Movelton Industries whenever relevant.',
      isGerman
        ? '5. HUMAN-WRITTEN COVER LETTER RULE (coverLetter field): MUST contain ONLY the 4 authentic body paragraphs — NO "ANSCHREIBEN", NO "Bewerbung als ...", NO "Sehr geehrte Damen und Herren,", NO addresses, dates, or closing signature (the PDF adds all of those automatically). Write like a REAL human engineer sending a thoughtful, grounded letter — warm, plain-spoken, confident without sounding robotic or salesy. AVOID AI clichés ("es ist mir eine große Freude", "dynamisches Umfeld", "Synergien nutzen", "maßgeschneidert", "einzigartige Kombination", "zutiefst fasziniert"). Vary sentence lengths naturally, reference concrete hands-on moments. STRICT WORD COUNT: 320 to 350 words total across exactly 4 paragraphs.'
        : '5. HUMAN-WRITTEN COVER LETTER RULE (coverLetter field): MUST contain ONLY the 4 authentic body paragraphs — NO "COVER LETTER", NO "Application for ...", NO "Dear Hiring Manager,", NO addresses, dates, or closing signature (the PDF adds all of those automatically). Write like a REAL human engineer speaking directly to another human — grounded, honest, warm, specific, and naturally paced. STRICTLY BAN AI clichés ("I am thrilled to apply", "delve into", "testament to", "spearheaded", "leverage my expertise", "synergy", "dynamic environment", "proven track record"). STRICT WORD COUNT: 320 to 350 words total across exactly 4 paragraphs.',
      `6. CV must be 10/10 ATS-friendly plain text (no markdown ** or ##) using this exact layout:\n   - Line 1: candidate full name\n   - Line 2: City | Phone | Email\n   - Line 3: LinkedIn URL\n   - UPPERCASE section headings (${headingGuide})\n   - For EVERY experience entry and education entry, leave a blank line before it, then put:\n     Line A: Company · Location | Dates (e.g. "SCA Logistics & Fulfillment GmbH · Ingolstadt, Germany | Apr 2024–Present", "Hochschule Kaiserslautern · Germany | Present")\n     Line B: Role Title (or Degree Title)\n     Lines C+: Bullet points starting with "• "\n   - Under ${isGerman ? 'FACHKENNTNISSE' : 'KNOWLEDGE & SKILLS'}, output exactly 7 categorized lines formatted as "Category: items" covering: ${isGerman ? 'Werkstoffe und Polymere, Kryotechnik und Wasserstoff, Prüf- und Analysemethoden, CAD und Simulation, Fertigungsverfahren, Logistik und Planung, Arbeitsweise und Führung' : 'Materials & Polymers, Cryogenics & Hydrogen, Testing Methods, CAD & Simulation, Manufacturing Processes, Logistics & Operations, Professional Strengths'}.`,
      '7. No markdown formatting characters like ** or ##.',
      '',
      masterDossier,
      '',
      'TARGET JOB:',
      JSON.stringify(job, null, 2),
      '',
      'SUGGESTED MATCHED KEYWORDS:',
      keywords.length ? keywords.join(', ') : 'Extract relevant keywords directly from the job description.',
      '',
      'EDITABLE PROFILE OVERRIDES (merge with dossier above):',
      JSON.stringify(profile, null, 2),
    ].join('\n');

    try {
      const { data, usedProvider, usedModel, failoverNote } = await runWithSeriesFallback({
        preferredProvider: provider,
        preferredModel: model,
        systemInstruction: isGerman
          ? 'Du bist ein erfahrener deutscher Karriereberater und Ingenieur-Redakteur. Schreibe das Anschreiben absolut menschlich, ehrlich und ungestelzt — ohne KI-Floskeln! Antworte strikt auf idiomatischem Deutsch. Das Feld coverLetter darf NUR die 4 Absätze des Fließtextes (320–350 Wörter, ohne Überschrift, Betreff, Anrede oder Grußformel) enthalten. Gib gültiges JSON zurück.'
          : 'You are a seasoned engineering mentor helping a real candidate write naturally to a hiring manager. Write the coverLetter field so it reads unmistakably human-written — warm, grounded, specific, and completely free of robotic AI clichés (strictly 320–350 words across 4 paragraphs, body ONLY — NO heading, NO subject line, NO greeting, NO sign-off). Return valid JSON.',
        userPrompt,
        jsonSchema: schema,
      });

      const cvText = typeof data.cv === 'string' ? data.cv.trim() : '';
      let clText = typeof data.coverLetter === 'string' ? data.coverLetter.trim() : '';
      // Belt-and-suspenders strip if any provider still prepends heading/subject/salutation
      clText = clText
        .replace(/^\s*(ANSCHREIBEN|COVER\s+LETTER)\s*/i, '')
        .replace(/^\s*(?:subject:|betreff:)?\s*(?:bewerbung als|application for)[^\n]*\n*/i, '')
        .replace(/^\s*(?:sehr geehrte[^,\n]*,|dear\s+[^,\n]+,|respected\s+[^,\n]+,)\s*/i, '')
        .replace(/\n*\s*(?:mit freundlichen grüßen|sincerely|kind regards|best regards|yours sincerely)[\s\S]*$/i, '')
        .trim();

      const cvPlacements = Array.isArray(data.cvPlacements) ? data.cvPlacements : [];
      const letterPlacements = Array.isArray(data.letterPlacements) ? data.letterPlacements : [];

      res.json({
        ok: true,
        language,
        provider: usedProvider.name,
        model: usedModel,
        failoverNote,
        docs: {
          [cvKey]: cvText,
          [clKey]: clText,
        },
        placements: {
          [isGerman ? 'deCV' : 'enCV']: cvPlacements,
          [isGerman ? 'deCL' : 'enCL']: letterPlacements,
        },
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: formatError(err) });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CV Studio Lab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
