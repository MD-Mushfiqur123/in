export type QuoteVibe = 'grit' | 'calm' | 'spark' | 'truth';

export interface Quote { text: string; author: string; vibe: QuoteVibe }

export const QUOTES: Quote[] = [
  { text: 'Your brain is not broken. It is a racing car with bicycle brakes.', author: 'Dr. Edward Hallowell', vibe: 'truth' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain', vibe: 'spark' },
  { text: 'Done is better than perfect.', author: 'Sheryl Sandberg', vibe: 'grit' },
  { text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe', vibe: 'spark' },
  { text: 'It always seems impossible until it is done.', author: 'Nelson Mandela', vibe: 'grit' },
  { text: 'Small deeds done are better than great deeds planned.', author: 'Peter Marshall', vibe: 'calm' },
  { text: 'You do not have to see the whole staircase. Just take the first step.', author: 'Martin Luther King Jr.', vibe: 'calm' },
  { text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun', vibe: 'grit' },
  { text: 'Focus is about deciding what you are not going to do.', author: 'John Carmack', vibe: 'truth' },
  { text: 'Nothing is impossible. The word itself says I am possible.', author: 'Audrey Hepburn', vibe: 'spark' },
  { text: 'You do not rise to the level of your goals. You fall to the level of your systems.', author: 'James Clear', vibe: 'truth' },
  { text: 'Different is not less.', author: 'Dr. Temple Grandin', vibe: 'truth' },
  { text: 'A year from now you may wish you had started today.', author: 'Karen Lamb', vibe: 'spark' },
  { text: 'Do the hard thing while it is still small.', author: 'Lao Tzu', vibe: 'calm' },
];

export const VIBE_LABELS: Record<QuoteVibe, string> = {
  grit: 'Grit',
  calm: 'Calm',
  spark: 'Spark',
  truth: 'Truth',
};
