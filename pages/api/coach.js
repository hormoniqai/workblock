import OpenAI from 'openai';
import { PHASES } from '../../lib/phases';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { phase, sessions = [], name = 'Athlete' } = req.body;

  if (!process.env.OPENAI_API_KEY) {
    const p = PHASES[phase];
    return res.status(200).json({
      text: `[Demo mode — add OPENAI_API_KEY to .env.local to enable AI coaching]\n\n${p?.focus ?? ''}\n\nTips:\n${p?.tips?.map(t => `• ${t}`).join('\n') ?? ''}`,
    });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const recent = sessions.slice(-5);
  const avgEffort = recent.length
    ? (recent.reduce((a, b) => a + b.effort, 0) / recent.length).toFixed(1)
    : 'N/A';
  const log = recent
    .map(s => `${s.phase} phase — effort ${s.effort}/10, exercises: ${s.exercises?.map(e => e.name).join(', ') || 'none'}`)
    .join('\n');

  const phaseInfo = PHASES[phase];

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 350,
      messages: [
        {
          role: 'system',
          content: 'You are an elite strength and conditioning coach. Be direct, specific, and practical. No filler.',
        },
        {
          role: 'user',
          content: `Athlete: ${name} | Training phase: ${phaseInfo?.label} (${phaseInfo?.focus})\nRecent avg effort: ${avgEffort}/10\n\nLast 5 sessions:\n${log || 'None yet.'}\n\nGive today's training recommendation. Format: one sentence priority → 3 exercises with sets/reps → one phase cue. Under 120 words.`,
        },
      ],
    });

    const text = completion.choices[0]?.message?.content || 'Could not load recommendation.';
    res.status(200).json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
