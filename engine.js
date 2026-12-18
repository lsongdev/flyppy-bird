export const WIDTH = 320, HEIGHT = 480, FLOOR = 454;
const X = 78, R = 10, PIPE = 54;
export const BIRD_X = X, PIPE_WIDTH = PIPE;

export function newFlight() {
  return { y: 225, vy: 0, distance: 0, untilPipe: .8, pipes: [], score: 0, over: false };
}
export function flap(flight) {
  if (!flight.over) flight.vy = -247;
}
export function step(flight, dt, random = Math.random) {
  if (flight.over) return;
  const speed = 121 + Math.min(56, flight.score * 3);
  const travel = speed * dt;
  flight.distance += travel;
  flight.vy += 785 * dt;
  flight.y += flight.vy * dt;
  if (flight.y < R || flight.y > FLOOR - R) {
    flight.y = Math.max(R, Math.min(FLOOR - R, flight.y));
    flight.over = true;
    return;
  }
  flight.untilPipe -= dt;
  if (flight.untilPipe <= 0) {
    const gap = Math.max(111, 139 - flight.score * 2);
    const last = flight.pipes.at(-1);
    const center = last ? Math.max(96, Math.min(357, last.center + (random() - .5) * 130)) : 185 + random() * 65;
    flight.pipes.push({ x: WIDTH + 4, center, gap, passed: false });
    flight.untilPipe += 1.57;
  }
  for (const pipe of flight.pipes) {
    pipe.x -= travel;
    if (X + R > pipe.x && X - R < pipe.x + PIPE &&
      (flight.y - R < pipe.center - pipe.gap / 2 || flight.y + R > pipe.center + pipe.gap / 2)) {
      flight.over = true;
      return;
    }
    if (!pipe.passed && pipe.x + PIPE < X - R) {
      pipe.passed = true;
      flight.score++;
    }
  }
  flight.pipes = flight.pipes.filter(pipe => pipe.x + PIPE > 0);
}
