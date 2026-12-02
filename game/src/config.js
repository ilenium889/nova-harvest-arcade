// Nova Harvest — tuning: every number the game balances on lives here.
export const CONFIG = {
  width: 960,
  height: 640,
  dish: { width: 118, height: 18, yOffset: 54, keySpeed: 640, accel: 5200, friction: 0.86 },
  shard: {
    radius: 15,
    miniRadius: 9,
    baseSpeed: 92,
    speedPerWave: 15,
    spawnStart: 0.85,
    spawnMin: 0.30,
    spawnPerWave: 0.055,
    goldSpeed: 1.7,
    zigzagAmp: 46,
  },
  lives: 3,
  waveCatchTarget: 15,
  chainMax: 8,
  points: { normal: 10, gold: 50, mini: 5 },
  colors: {
    amber: '#ffb02e',
    cyan: '#2ee6ff',
    violet: '#b46bff',
    gold: '#ffe14d',
    void: '#17171f',
    magenta: '#ff4fd8',
    dish: '#7dffce',
  },
};

// The three catchable colours. Catching the same colour twice in a row grows the chain.
export const SHARD_COLORS = ['amber', 'cyan', 'violet'];
