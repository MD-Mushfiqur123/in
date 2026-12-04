import type { DomainSegment, EnergyLevel } from '../data/adhdData';

export interface RoutineStep { kind: 'anchor' | 'todo'; title: string; minutes?: number; domain?: DomainSegment; energy?: EnergyLevel }
export interface Routine { id: string; name: string; when: string; blurb: string; steps: RoutineStep[] }

export const ROUTINES: Routine[] = [
  {
    id: 'morning',
    name: 'Morning Launch',
    when: 'First 30 minutes of the day',
    blurb: 'The day starts with one small yes — before the inbox gets a vote.',
    steps: [
      { kind: 'anchor', title: 'Water before screens' },
      { kind: 'anchor', title: 'Look out a window for 2 minutes' },
      { kind: 'todo', title: 'Pick today\u2019s three', minutes: 5, domain: 'Life Admin', energy: 'Low Spoon' },
    ],
  },
  {
    id: 'deep-work',
    name: 'Deep Work Door',
    when: 'Your best focus window',
    blurb: 'One goal, one timer, soundscape on. The door closes, the ring spins.',
    steps: [
      { kind: 'anchor', title: 'Phone in another room' },
      { kind: 'todo', title: 'One deep-work focus block', minutes: 25, domain: 'Work', energy: 'High Focus' },
      { kind: 'anchor', title: 'Stand and stretch after' },
    ],
  },
  {
    id: 'reset',
    name: 'Brain Reset',
    when: 'When the fog rolls in',
    blurb: 'For the moment everything feels sticky. Two moves, then back in.',
    steps: [
      { kind: 'todo', title: 'Brain-dump everything on the mind', minutes: 5, domain: 'Quick Capture', energy: 'Low Spoon' },
      { kind: 'anchor', title: 'Walk one loop outside' },
      { kind: 'todo', title: 'Pick the smallest next step', minutes: 5, domain: 'Quick Capture', energy: 'Low Spoon' },
    ],
  },
  {
    id: 'wind-down',
    name: 'Wind Down',
    when: '60 minutes before bed',
    blurb: 'Tomorrow-you deserves a landing strip, not a mystery.',
    steps: [
      { kind: 'anchor', title: 'Screens dim, lights low' },
      { kind: 'todo', title: 'Set tomorrow\u2019s three', minutes: 5, domain: 'Life Admin', energy: 'Low Spoon' },
      { kind: 'anchor', title: 'Same bedtime ritual every night' },
    ],
  },
];
