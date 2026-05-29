const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { leadText, source, date } = req.body;
  if (!leadText) return res.status(400).json({ error: 'No lead data provided' });

  const prompt = `You are a lead scoring engine for Schbang, a premium digital marketing agency in India. Schbang's minimum retainer is ₹3.5 Lakh/month.

Network agencies (for leads below Schbang threshold):
- AMT: Tech-heavy work, AI integrations, CGI, website builds
- 88GB: Full-service agency, suited for larger Network clients
- Butterworks: Performance marketing, AI-driven campaigns
- SPEK: FMCG brands specifically
- Futurise: Project-based work (not retainers), one-off deliverables

SCORING (0–100):
Budget (0–30): stated ≥3.5L=30, 2–3.5L=22, 1–2L=14, <1L=5, not stated=10
Social presence (0–25): 100K+=25, 10K–100K=18, 1K–10K=12, <1K=5, none/unknown=6
Website quality (0–20): professional=20, decent=12, basic/free=6, none=0
Service scope (0–15): 3+ services=15, 2=10, 1=5
Message quality (0–10): detailed=10, moderate=6, vague=3, spam=0

ROUTING:
65–100 → SCHBANG
35–64 → NETWORK (assign best-fit agency from the 5 above)
0–34 → ARCHIVE

Respond ONLY with valid JSON, no markdown fences:
{"name":"","org":"","email":"","phone":"","service":"","budget_stated":"","score":0,"score_budget":0,"score_social":0,"score_website":0,"score_scope":0,"score_message":0,"route":"","heat":"","drop_reason":"","suggested_agency":"","agency_reason":"","confidence":"","flags":[]}

LEAD DATA:
${leadText}`;

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 900,
      messages: [{ role: 'user', content: prompt }],
    });

    const raw = message.content.find(b => b.type === 'text')?.text || '';
    const result = JSON.parse(raw.replace(/```json|```/g, '').trim());
    result.source = source || 'Website form';
    result.date = date || new Date().toISOString().split('T')[0];
    res.status(200).json(result);
  } catch (e) {
    console.error('Scoring error:', e.message);
    res.status(500).json({ error: e.message });
  }
};
