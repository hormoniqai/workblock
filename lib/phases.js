export const PHASES = {
  base: {
    label: 'Base',
    color: '#6366f1',
    weeks: '1–2',
    focus: 'Build aerobic capacity and movement quality. Lower intensity, higher volume.',
    tips: ['Prioritise form over load', 'Keep RPE 6–7', 'Add an extra mobility session'],
  },
  build: {
    label: 'Build',
    color: '#f59e0b',
    weeks: '3–4',
    focus: 'Progressive overload. Increase weight or volume each session.',
    tips: ['Aim for 2–5% load increase weekly', 'RPE 7–8', 'Track sleep — recovery drives adaptation'],
  },
  peak: {
    label: 'Peak',
    color: '#ef4444',
    weeks: '5–6',
    focus: 'Max intensity. Fewer reps, heavier load, full recovery between sets.',
    tips: ['RPE 8–9+', 'Reduce volume by 20%', 'No new movements — master what you know'],
  },
  recovery: {
    label: 'Recovery',
    color: '#10b981',
    weeks: '7–8',
    focus: 'Active recovery. Let adaptations consolidate. Light movement only.',
    tips: ['RPE below 6', 'Walks, yoga, mobility', 'Sleep 8+ hours'],
  },
};

export const PHASE_ORDER = ['base', 'build', 'peak', 'recovery'];
