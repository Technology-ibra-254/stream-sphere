// Conversational ("Beta") search: turns a natural-language prompt into a short
// editorial answer plus grouped title suggestions. Uses the Lovable AI gateway.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { query } = await req.json().catch(() => ({ query: '' }));
    if (!query || typeof query !== 'string' || query.trim().length < 2) {
      return json({ error: 'query required' }, 400);
    }

    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) return json({ error: 'ai_unavailable' }, 503);

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3.5-flash',
        messages: [
          {
            role: 'system',
            content:
              'You are iBlix Search, a film & TV recommendation engine. Given a viewer prompt (a mood, theme, vibe, actor, or plain title), reply ONLY by calling the tool. ' +
              'Write a warm 1-2 sentence answer describing the set of titles. Return 6-10 "topMatches" (the strongest, most famous fits) and 2-3 extra themed groups of 5-8 titles each with short human group names (e.g. "Women Behind the Camera"). ' +
              'Use exact, well-known official English titles only. Never invent titles. No duplicates across groups.',
          },
          { role: 'user', content: query.slice(0, 300) },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'render_results',
              description: 'Return the answer and grouped title suggestions',
              parameters: {
                type: 'object',
                properties: {
                  answer: { type: 'string' },
                  topMatches: { type: 'array', items: { type: 'string' }, maxItems: 10 },
                  groups: {
                    type: 'array',
                    maxItems: 3,
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        titles: { type: 'array', items: { type: 'string' }, maxItems: 8 },
                      },
                      required: ['name', 'titles'],
                      additionalProperties: false,
                    },
                  },
                },
                required: ['answer', 'topMatches', 'groups'],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: 'function', function: { name: 'render_results' } },
      }),
    });

    if (res.status === 429) return json({ error: 'rate_limited' }, 429);
    if (res.status === 402) return json({ error: 'payment_required' }, 402);
    if (!res.ok) {
      console.error('gateway error', res.status, await res.text());
      return json({ error: 'ai_error' }, 502);
    }

    const data = await res.json();
    const call = data?.choices?.[0]?.message?.tool_calls?.[0];
    let parsed: { answer?: string; topMatches?: string[]; groups?: { name: string; titles: string[] }[] } = {};
    try {
      parsed = JSON.parse(call?.function?.arguments ?? '{}');
    } catch {
      return json({ error: 'ai_parse_failed' }, 502);
    }

    return json({
      answer: parsed.answer ?? '',
      topMatches: (parsed.topMatches ?? []).filter(Boolean).slice(0, 10),
      groups: (parsed.groups ?? []).filter((g) => g?.name && g.titles?.length).slice(0, 3),
    });
  } catch (e) {
    console.error(e);
    return json({ error: 'unexpected' }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
