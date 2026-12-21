// Creates one ball at a time. Data is in memory for now (MongoDB comes next).
export const balls = [];
let seq = 0;
let loop = 1, innings, runs, wickets, legal, target;

function startInnings(n) {
  innings = n; runs = 0; wickets = 0; legal = 0;
}
startInnings(1);

// Repeated entries make that outcome more likely
const OUTCOMES = [0,0,0,0,1,1,1,1,1,2,2,3,4,4,6,'W','WD','NB'];

export function nextBall() {
  const pick = OUTCOMES[Math.floor(Math.random() * OUTCOMES.length)];
  const extra = pick === 'WD' ? 'wide' : pick === 'NB' ? 'noball' : null;
  const wicket = pick === 'W';
  const batRuns = typeof pick === 'number' ? pick : 0;
  const total = batRuns + (extra ? 1 : 0);

  const over = Math.floor(legal / 6);
  const ballInOver = (legal % 6) + 1;

  runs += total;
  if (wicket) wickets++;
  if (!extra) legal++; // wides and no-balls don't count in the over

  const ball = {
    type: 'ball', seq: ++seq, matchId: 'demo', loop, innings,
    over, ball: ballInOver, batRuns, extra, totalRuns: total, wicket,
    score: {
      runs, wickets,
      overs: `${Math.floor(legal / 6)}.${legal % 6}`,
      runRate: legal ? Number(((runs * 6) / legal).toFixed(2)) : 0,
      target: innings === 2 ? target : null
    }
  };
  balls.push(ball);

  const chased = innings === 2 && runs >= target;
  if (wickets === 10 || legal === 120 || chased) {
    if (innings === 1) { target = runs + 1; startInnings(2); }
    else { loop++; startInnings(1); } // loop forever, seq keeps increasing
  }
  return ball;
}

export const ballsSince = (since) => balls.filter(b => b.seq > since);
export function restore(old) {
  if (!old.length) return;
  balls.push(...old);
  seq = old.at(-1).seq;
  loop = old.at(-1).loop + 1;
}
export const state = () => ({ loop, innings, legal });