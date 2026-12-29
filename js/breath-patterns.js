// The same phase boundaries drive the flower, countdown, and recorded prompts.
function pattern(title, rounds, lengths) {
  const keys = lengths.length === 4 ? ['inhale', 'holdBreath', 'exhale', 'holdBreath'] : ['inhale', 'exhale'];
  let cycle = 0;
  const phases = lengths.map((seconds, i) => {
    const start = cycle;
    cycle += seconds;
    return { key: keys[i], start, seconds, full: i === 1 };
  });
  return { title, rounds, phases, cycle, duration: rounds * cycle };
}

export const exercises = {
  hum: pattern('humming', 30, [4, 6]),
  slow: pattern('slowBreathing', 50, [3, 3]),
  long: pattern('longExhale', 30, [4, 6]),
  box: pattern('boxBreathing', 4, [4, 4, 4, 4]),
};
export const ending = pattern('threeBreaths', 3, [4, 4]);

export function currentBreath(exercise, seconds) {
  if (seconds >= exercise.duration) return null;
  const round = Math.floor(seconds / exercise.cycle);
  const position = seconds - round * exercise.cycle;
  const index = exercise.phases.findIndex(p => position < p.start + p.seconds);
  const { key, start, seconds: length } = exercise.phases[index];
  const age = position - start;
  const fraction = age / length;
  const eased = (1 - Math.cos(fraction * Math.PI)) / 2;
  const size = key === 'inhale' ? eased : key === 'exhale' ? 1 - eased : exercise.phases[index].full ? 1 : 0;
  return { key, index, round, age, fraction, size, remaining: Math.ceil(length - age) };
}

// Length changes the number of whole breaths, never the pace.
export const lengths = [
  { scale: 0.8, label: 'short', minutes: 2, boxes: 2 },
  { scale: 1, label: 'standard', minutes: 5, boxes: 4 },
  { scale: 1.25, label: 'long', minutes: 10, boxes: 8 },
  { scale: 'flex', label: 'flex60', minutes: 15, boxes: 12 },
];

// Keep session length independent of pace. Both timed rhythms divide a minute.
const slower = { hum: [5, 7], slow: [5, 5], long: [6, 9], box: [6, 6, 6, 6] };
export function defaultPace(id) {
  return id === 'hum' ? 'slower' : 'steady';
}

export function practice(id, scale, pace = defaultPace(id)) {
  const { minutes, boxes } = lengths.find(l => l.scale === scale) ?? lengths[1];
  if (id === 'focus') return { title: 'ownPace', phases: [], duration: minutes * 60 };
  const values = pace === 'slower' ? slower[id] : exercises[id].phases.map(p => p.seconds);
  const cycle = values.reduce((sum, n) => sum + n, 0);
  return pattern(exercises[id].title, id === 'box' ? boxes : minutes * 60 / cycle, values);
}
