export const balls = [];
let seq = 0;
let loop = 1, innings, runs, wickets, legal, target;

const TEAMS = [
  ['Rohit','Gill','Kohli','Surya','Rahul','Hardik','Jadeja','Axar','Kuldeep','Bumrah','Siraj'],
  ['Head','Warner','Smith','Marsh','Maxwell','Stoinis','Inglis','Cummins','Starc','Zampa','Hazlewood']
];
let striker, other, nextIn;

function startInnings(n) {
  innings = n; runs = 0; wickets = 0; legal = 0;
  striker = 0; other = 1; nextIn = 2;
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
  const batter = TEAMS[innings - 1][striker];

  const over = Math.floor(legal / 6);
  const ballInOver = (legal % 6) + 1;

  runs += total;
  if (wicket) wickets++;
  if (!extra) legal++; // wides and no-balls don't count in the over

  const ball = {
    type: 'ball', batter, seq: ++seq, matchId: 'demo', loop, innings,
    over, ball: ballInOver, batRuns, extra, totalRuns: total, wicket,
    score: {
      runs, wickets,
      overs: `${Math.floor(legal / 6)}.${legal % 6}`,
      runRate: legal ? Number(((runs * 6) / legal).toFixed(2)) : 0,
      target: innings === 2 ? target : null
    }
  };
  balls.push(ball);
  if (balls.length > 20000) balls.splice(0, balls.length - 20000);

  if (wicket) striker = nextIn++;
  else if (batRuns % 2) [striker, other] = [other, striker];
  if (!extra && legal % 6 === 0) [striker, other] = [other, striker];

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