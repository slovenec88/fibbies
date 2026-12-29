// Arrive, shake, be still, dance, rest. The opening is brief at every length.
export const sequences = [
  [8, 84, 24, 50, 14],
  [8, 240, 38, 80, 14],
  [10, 300, 120, 350, 60],
  [10, 360, 120, 590, 120],
];

// The guide and figure build together. Timings inside the shake use the
// four-minute version as a reference, with a fixed ten-second finish.
export function cuesFor(index, seconds, copy, seated) {
  const { arrive, shake, still, move, rest } = copy.cues;
  const posture = Number(seated);
  let cues;
  switch (index) {
    case 0:
      cues = [[0, arrive[posture]]];
      break;
    case 1:
      cues = [0, 24, 54, 78, 102, 127, 149, 178, 202, 230].flatMap((beat, i) => {
        if (seconds < 100 && [3, 5, 7].includes(i)) return [];
        const at = Math.round(beat * (seconds - 10) / 230);
        const text = seated ? copy.cues.seated[i] ?? shake[i] : shake[i];
        return [[at, text]];
      });
      break;
    case 2:
      cues = [[0, still[0]], [6, still[1]], [seconds - 6, still[2]]];
      break;
    case 3:
      cues = [[0, move[0]], [Math.round(seconds * .62), move[1]], [seconds - 9, move[2]]];
      break;
    case 4:
      cues = [[0, rest[0]], [seconds - 7, rest[1]]];
  }
  return cues.map(([at, text]) => ({ at, text }));
}
export const total = row => row.reduce((sum, seconds) => sum + seconds, 0);

export function stageAt(row, seconds) {
  let start = 0;
  for (const [index, duration] of row.entries()) {
    if (seconds < start + duration) return { index, start, duration, age: seconds - start };
    start += duration;
  }
  return null;
}

const { sin, cos, PI } = Math;
const ease = amount => (1 - cos(PI * Math.min(1, Math.max(0, amount)))) / 2;

// A downbeat compresses the knees. Let the hips change sides more slowly,
// while shoulders, elbows and loose forearms each arrive a little later.
export function shakePose(index, seconds, duration, seated) {
  const phase = seconds * 2 * PI;
  const envelope = ease(seconds / 1.6) * ease((duration - seconds) / 1.6);
  const progress = seconds / duration;
  // First knees, then hips, then shoulders. The seated version leads with the hands.
  const build = ease((progress - .035) / .16);
  const liftArms = seated ? .7 + .3 * build : .12 + .88 * build;
  const surge = ease((progress - .45) / .12) + ease((progress - .8) / .12);
  const beat = phase * 162 / 60;
  const shake = index === 1 ? envelope * (.54 + .3 * build + .06 * surge + .07 * sin(beat / 16) + .04 * sin(beat / 7)) : 0;
  const dip = .5 + .5 * cos(beat);
  const roll = sin(beat / 2 - .45);
  const shimmy = sin(beat - .8);
  // Lead the demo into an overhead sweep while keeping the same dance tempo.
  const groove = phase * 108 / 60 + (duration <= 10 ? 24 * 2 * PI : 0);
  const dance = index === 3 ? envelope * ease(seconds / Math.min(12, duration / 4)) * ease((duration - seconds) / Math.min(9, duration / 4)) : 0;
  const sway = dance * cos(groove / 2 - .35);
  const tilt = shake * liftArms * (4 * shimmy - 3 * roll)
    + dance * (7 * cos(groove / 2 - 1.8) + 4 * sin(groove / 8));
  const lean = tilt * PI / 180;
  const head = -90 + tilt * .4 + 2 * sway;
  const x = seated ? 75 : 100 + shake * (4 * roll + 1.8 * sin(beat / 8)) + 12 * sway;
  const y = seated ? 141 : 107
    + shake * (2 + 10 * dip) + dance * (5 + 2.5 * cos(groove));

  // Measure both arm angles from vertical. Build the target from Figure's
  // upper arm and forearm so even a fast flick stays inside the elbow's reach.
  function hand(side) {
    const sign = seated ? 1 : side;
    const shoulder = seated ? 0 : side * 15;
    const flutter = beat - 1.3 + side * (.55 + .45 * sin(beat / 8));
    const lift = .5 + .5 * sin(beat / 8 + side * 1.4);
    // Trade the lead between hands, opening into a wider sweep every four beats.
    const arc = groove / 4 + side * (1.1 + .6 * sin(groove / 16));
    const sweep = .5 + .5 * sin(arc);
    // Arms swing inwards and release in phrases. The standing figure
    // leads with the elbow. In profile, the seated figure leads with the hand.
    const wrap = seated ? 0 : shake * liftArms * ease(1.62 * sin(beat / 10 - 2.1 - side * .94) - .55);
    const open = shake * liftArms - wrap;
    const upper = (seated ? .06 + side * .14 : .4)
      + open * (.14 + (seated ? .42 : .8) * lift + .21 * sin(flutter) + side * .09 * roll)
      - wrap * (.21 + .12 * sin(flutter))
      + dance * (.3 + (seated ? 1.54 : 2.18) * sweep + .14 * sin(groove / 2));
    const bend = (seated ? 1.05 : .32)
      + open * ((seated ? .15 : .31) + (seated ? .42 : -.32) * sin(flutter - .95) + .14 * sin(beat / 3))
      + wrap * (1.75 + .10 * side + .37 * sin(flutter - .95))
      + dance * ((seated ? -.3 : .31) + .27 * cos(arc - .6) + .12 * sin(groove - .9));
    const forearm = upper + (seated ? bend : -bend);
    return [
      x + 52 * sin(lean) + shoulder * cos(lean) + sign * (28 * sin(upper) + 26 * sin(forearm)),
      y - 52 * cos(lean) + shoulder * sin(lean) + 28 * cos(upper) + 26 * cos(forearm),
    ];
  }
  const body = { h: [x, y], t: -90 + tilt, n: head, hN: hand(1), hF: hand(-1) };
  return seated
    ? { ...body, fN: [116, 180], fF: [103, 180], kb: [-1, -1], eb: [1, 1], ft: [0, 0] }
    : { ...body, fN: [121, 180], fF: [79, 180], kb: [-1, 1], eb: [-1, 1] };
}
