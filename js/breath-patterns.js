// The same phase boundaries drive the flower, countdown, and recorded prompts.
function pattern(title, rounds, lengths) {
  const keys = lengths.length === 4 ? ['inhale', 'holdBreath', 'exhale', 'holdBreath'] : ['inhale', 'exhale'];
  let cycle = 0;
  const phases = lengths.map((seconds, i) => {
    const start = cycle;
    cycle += seconds;
    return { key: keys[i], start, seconds };
  });
  return { title, rounds, phases, cycle, duration: rounds * cycle };
}

export const exercises = {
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
  const size = key === 'inhale' ? eased : key === 'exhale' ? 1 - eased : index === 1 ? 1 : 0;
  return { key, index, round, age, fraction, size, remaining: Math.ceil(length - age) };
}
