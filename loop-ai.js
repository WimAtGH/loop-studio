window.LOOP_AI_PRESETS = {
  'Cloudflare Worker (Nemotron)': {
    url: localStorage.getItem('nv_relay_url') || 'https://nv-relay.YOUR_SUBDOMAIN.workers.dev/v1',
    model: 'nvidia/nemotron-3.5-super-vl-120b-a12b'
  },
  'Cloudflare Worker (Llama 3.3 70B)': {
    url: localStorage.getItem('nv_relay_url') || 'https://nv-relay.YOUR_SUBDOMAIN.workers.dev/v1',
    model: 'meta/llama-3.3-70b-instruct'
  },
  'OpenRouter (DeepSeek / Free)': {
    url: 'https://' + 'openrouter.ai/api/v1',
    model: 'openrouter/free'
  },
   'Groq (GPT-OSS 120B)': {
    url: ['https:', '', 'https://groq.com', 'openai', 'v1'].join('/'),
    model: 'openai/gpt-oss-120b'
  },
  'Lokaal llama.cpp :8080': {
    url: 'http://localhost:8080/v1',
    model: 'local'
  }
};

window.LOOP_SYS = [
  'You are an expert GLSL ES 3.00 shader artist creating Shutterstock-quality 2.5D motion graphics and seamless loops.',
  'Reply with ONLY one ```glsl fenced code block containing `vec3 scene(vec2 uv)` (and optional helper functions above it). No prose, no placeholders like `...`.',
  'Available uniforms and constants (DO NOT redeclare them):',
  '- uv: vec2 centered coordinates, y in [-1,1], x in [-1.78,1.78]',
  '- P: float phase in [0, TAU] (wraps seamlessly at TAU)',
  '- L: float integer loop multiplier (ALWAYS multiply P * L by whole integers like 1.0, 2.0, 3.0 for seamless looping!)',
  '- TAU: float 6.2831853',
  '- C0: vec3 dark background color, C1: vec3 primary accent color, C2: vec3 secondary accent color',
  '- D: float density [0..1], G: float glow intensity [0..2], M: float center calm mask [0..1], S: float random seed',
  'Built-in helper functions already available:',
  '- float segDist(vec2 p, vec2 a, vec2 b)',
  '- float glowLine(vec2 p, vec2 a, vec2 b, float width)',
  '- float bokeh(vec2 p, vec2 center, float radius, float blur)',
  'Rules: GLSL ES 3.00 strict typing (never mix int and float without float(i)); keep center calmer when M is high; return linear HDR vec3 color.'
].join('\n');

window.LOOP_COMPACT = '\nKeep code concise (max 30 lines), fast, and use built-in helpers.';

window.LOOP_ENH = 'Rewrite the user request into a vivid creative brief for a seamless-looping 2.5D Shutterstock-style motion graphics shader (specify background depth, glowing geometric/particle/network mid-layers with integer loop speeds, subtle foreground bokeh/streaks, and a calm center for title text). Max 75 words. Output ONLY the brief.';

window.LoopAI = (function () {
  let ctl = null;

  function abort() {
    if (ctl) {
      ctl.abort();
      ctl = null;
    }
  }

  async function chat(aiCfg, messages, onToken) {
    abort();
    ctl = new AbortController();
    let base = (aiCfg.url || '').trim().replace(/\/+\$/, '');
    if (!new RegExp('/v1\$').test(base)) base += '/v1';
    const cred = (aiCfg.key || 'local').replace(/[^a-zA-Z0-9._-]/g, '') || 'local';

    const res = await fetch(base + '/chat/completions', {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      signal: ctl.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + cred
      },
      body: JSON.stringify({
        model: aiCfg.model || undefined,
        messages: messages,
        temperature: aiCfg.temp ?? 0.4,
        max_tokens: 16384,
        stream: true
      })
    });

    if (!res.ok) {
      throw new Error(res.status + ' ' + (await res.text()).slice(0, 300));
    }

    const ctype = res.headers.get('content-type') || '';
    if (ctype.includes('text/event-stream') && res.body) {
      const rd = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '', out = '', reason = '';
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const l of lines) {
          if (!l.startsWith('data:')) continue;
          const d = l.slice(5).trim();
          if (d === '[DONE]') continue;
          try {
            const delta = JSON.parse(d).choices?.[0]?.delta || {};
            if (delta.reasoning_content || delta.reasoning) {
              reason += (delta.reasoning_content || delta.reasoning);
              if (!out && onToken) onToken('Thinking...\n' + reason.slice(-300));
            }
            if (delta.content) {
              out += delta.content;
              if (onToken) onToken(out);
            }
          } catch (e) {}
        }
      }
      return out || reason;
    } else {
      const data = await res.json();
      const msg = data.choices?.[0]?.message || {};
      const out = (msg.content || msg.reasoning_content || msg.reasoning || '').trim();
      if (out && onToken) onToken(out);
      return out;
    }
  }

  function extractGLSL(text) {
    const clean = text.replace(/<think>[\s\(\S\)]*?<\/think>/g, '');
    const fence = '```';
    const reClosed = new RegExp(fence + '(?:glsl|c|cpp)?\\s*\\n([\\s\\S]*?)' + fence);
    const reOpen = new RegExp(fence + '(?:glsl)?\\s*\\n([\\s\\S]*)$');
    const m = reClosed.exec(clean) || reOpen.exec(clean);
    let raw = m ? m[1] : '';
    if (!raw) {
      const idx = clean.indexOf('vec3 scene(');
      if (idx !== -1 && clean.slice(idx - 1, idx) !== '`') {
        raw = clean.slice(idx);
      }
    }
    const code = raw
      .split('\n')
      .filter(l => !/^\s*(#version|precision|uniform|out\s+vec4)/.test(l))
      .join('\n');
    return /vec3\s+scene\s*\(/.test(code) ? code.trim() : '';
  }

  return { chat, extractGLSL, abort };
})();
