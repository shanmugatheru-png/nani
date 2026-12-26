import { useEffect, useState } from 'react';
import { ArrowRight, Check, RefreshCw } from 'lucide-react';
import type { AiProviderId, ProviderStatus } from '../types';

interface SettingsViewProps {
  provider: AiProviderId;
  model: string;
  onSelectProviderModel: (provider: AiProviderId, model: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export function SettingsView({
  provider,
  model,
  onSelectProviderModel,
  onNotify,
}: SettingsViewProps) {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState<AiProviderId | null>(null);
  const [selectedModels, setSelectedModels] = useState<Record<string, string>>({});
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; text: string }>>({});

  const loadProviders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/providers');
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.providers)) {
        setProviders(data.providers);
        const defaults: Record<string, string> = {};
        for (const p of data.providers as ProviderStatus[]) {
          defaults[p.id] = p.id === provider && p.models.includes(model) ? model : p.defaultModel;
        }
        setSelectedModels(defaults);
      }
    } catch {
      onNotify('Could not load provider status from server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProviders();
  }, []);

  const handleTest = async (p: ProviderStatus) => {
    const targetModel = selectedModels[p.id] || p.defaultModel;
    setTestingId(p.id);
    try {
      const res = await fetch('/api/ai-test', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: p.id, model: targetModel }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Connection test failed.');
      }
      setTestResults((prev) => ({
        ...prev,
        [p.id]: {
          ok: true,
          text: `Connected · ${data.model} · ${data.latencyMs} ms`,
        },
      }));
      onNotify(`${p.name} connection verified.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Test failed.';
      setTestResults((prev) => ({
        ...prev,
        [p.id]: { ok: false, text: message },
      }));
      onNotify(message, 'error');
    } finally {
      setTestingId(null);
    }
  };

  const configuredCount = providers.filter((p) => p.configured).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9b1c31] mb-1">Automatic series failover</p>
          <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[#211519]">
            AI settings
          </h1>
          <p className="text-sm text-[#685057] mt-1 max-w-2xl">
            Requests run in series: if Google Gemini hits a rate limit or error, the server automatically switches to OpenAI (ChatGPT), then Groq Cloud, then the remaining configured providers below.
          </p>
        </div>
        <button
          type="button"
          onClick={loadProviders}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#211519] bg-white/85 border border-[#d8bec5] hover:bg-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh status
        </button>
      </div>

      {/* Series Failover Flow Bar */}
      <section className="glass-panel rounded-xl px-6 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#211519]">
          <span className="text-[#9b1c31] font-mono tabular-nums">01</span>
          <span>Google Gemini</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#a78690]" />
          <span className="text-[#9b1c31] font-mono tabular-nums">02</span>
          <span>OpenAI (ChatGPT)</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#a78690]" />
          <span className="text-[#9b1c31] font-mono tabular-nums">03</span>
          <span>Groq Cloud</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#a78690]" />
          <span className="text-[#685057]">Remaining free/low-cost providers</span>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#685057] shrink-0">
          {configuredCount} of {providers.length || 8} configured
        </span>
      </section>

      <section className="glass-panel rounded-xl divide-y divide-[#ebdadd]">
        {loading && providers.length === 0 ? (
          <div className="p-8 text-sm text-[#7d626a]">Checking server-side providers…</div>
        ) : (
          providers.map((p, index) => {
            const isActive = provider === p.id;
            const currentModel = selectedModels[p.id] || p.defaultModel;
            const result = testResults[p.id];
            const stepNum = String(index + 1).padStart(2, '0');

            return (
              <div key={p.id} className="p-5 md:p-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-4 min-w-0 max-w-xl">
                  <span className="font-mono tabular-nums text-xs font-medium text-[#9b1c31] pt-1 shrink-0">
                    {stepNum}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#191826]">{p.name}</h2>
                      <span className="text-xs text-[#6f6d82]">· {p.tier}</span>
                      <span
                        className={`text-xs font-medium ${
                          p.configured ? 'text-[#15803d]' : 'text-[#b45309]'
                        }`}
                      >
                        · {p.configured ? 'Configured' : 'Secret not set'}
                      </span>
                    </div>
                    <p className="text-sm text-[#4a485b] mt-1">{p.description}</p>
                    <p className="text-xs text-[#6f6d82] mt-1 font-mono">
                      Secret name: {p.envVar}
                    </p>

                    {result && (
                      <p
                        className={`mt-2 text-xs font-medium ${
                          result.ok ? 'text-[#15803d]' : 'text-[#991b1b]'
                        }`}
                      >
                        {result.text}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 lg:pl-0">
                  <select
                    value={currentModel}
                    onChange={(e) => {
                      const nextModel = e.target.value;
                      setSelectedModels((prev) => ({ ...prev, [p.id]: nextModel }));
                      if (isActive) {
                        onSelectProviderModel(p.id, nextModel);
                      }
                    }}
                    className="px-2.5 py-2 text-xs text-[#191826] bg-white border border-[#d9d8e4] rounded-md"
                  >
                    {p.models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={testingId === p.id}
                    onClick={() => handleTest(p)}
                    className="px-3 py-2 text-xs font-medium text-[#211519] bg-[#f4e6e9] hover:bg-[#ecd7dc] disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {testingId === p.id ? 'Testing…' : 'Test'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectProviderModel(p.id, currentModel);
                      onNotify(`Series starts with ${p.name} (${currentModel}).`);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#9b1c31] text-white'
                        : 'bg-white text-[#211519] border border-[#d8bec5] hover:bg-[#faf2f4]'
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5" />}
                    {isActive ? 'Primary' : 'Set primary'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      <div className="glass-panel rounded-xl p-5 text-xs text-[#685057] leading-relaxed">
        Configure backup provider secrets in <span className="font-semibold text-[#211519]">Settings &gt; Secrets</span> using each exact secret name above. Any provider without a secret is skipped automatically during series failover without slowing down your request.
      </div>
    </div>
  );
}
