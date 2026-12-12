import * as fs from "fs";
import HM from "hashmap";
import md5 from "js-md5";
import PQ from "js-priority-queue";
import _ from "lodash";
const infile: string = process.argv[2] || "input";
const isTest = infile.includes("test")

function cached<T extends Function>(fn: T): T {
  const cache = new HM();
  function inner() {
    let key = [...arguments];
    if (cache.has(key)) {
      return cache.get(key)
    }
    let res = fn(...arguments)
    cache.set(key, res)
    return res;
  }
  return inner as any;
}

function trnum(val: string): number | string {
  let nn = Number(val);
  if (val !== "" && isFinite(nn)) {
    return nn;
  }
  return val;
}
function decimalToHex(d, padding) {
  var hex = Number(d).toString(16);
  padding =
    typeof padding === "undefined" || padding === null
      ? (padding = 2)
      : padding;

  while (hex.length < padding) {
    hex = "0" + hex;
  }

  return hex;
}

const up = ([a,b]) => [a-1, b];
const down = ([a,b]) => [a+1, b];
const left = ([a,b]) => [a, b-1];
const right = ([a,b]) => [a, b+1];
const dirs = [up, down, left, right]

function incHM(tab: HM<unknown, number>, key: unknown, inc: number, dv = 0) {
  let ov = tab.get(key) || dv;
  tab.set(key, ov + inc);
}
let DEBUG = true;

function dbg(expression: any, message: string = ""): any {
  if (!DEBUG) {
    return expression;
  }
  if (message) {
    console.log(message, expression);
  } else {
    console.log(expression);
  }
  return expression;
}

function answer(part, value) {
  console.log(`Answer ${part}: ${value}`);
}

var contents = fs
  .readFileSync(infile, "utf8")
  .split("\n")
  .map((s) => s.trim())
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
type MAP = string[][];
type COORD = [number, number]
type PATHLIST = COORD[];
type PASSAGES = HM<COORD, COORD[]>
type ROOM = {
  label: string,
  recursive: MAP,
  mundane: MAP,
  passages: PASSAGES[];
}
let recursive: MAP = []
let mundane: MAP = [];
let label: string;
let rooms = new HM<string, ROOM>();
let sstate = 0;
contents.forEach((line: string) => {
  let match;
  if ((match = line.match(/Room "(\w)":/))) {
    recursive = [];
    mundane = [];
    label = match[1];
    rooms.set(label, {
      label,
      recursive,
      mundane,
      passages: []
    });
    sstate = 1;
  }
  if (line.length === 0) {
    ++sstate;
  } else {
    switch (sstate) {
      case 2: {
        recursive.push(line.split(""));
        break;
      }
      case 3: {
        mundane.push(line.split(""));
        break;
      }
    }
  }
});

// Only the middle door of each side ever connects to anything, so a room of any
// recursion level is fully described by a 4x4 matrix of distances between its
// door cells. Build level k+1 from level k by running Dijkstra on the (w x w)
// grid of children, with 4 door nodes per child.
const EXPANSIONS = 8;
const SIDE = { U: 0, D: 1, L: 2, R: 3 };
type MAT = number[][];

function baseMatrix(mundane: MAP): MAT {
  const n = mundane.length;
  const doors: COORD[] = [
    [0, mundane[0].indexOf(".")],
    [n - 1, mundane[n - 1].indexOf(".")],
    [mundane.findIndex((r) => r[0] === "."), 0],
    [mundane.findIndex((r) => r[n - 1] === "."), n - 1],
  ];
  return doors.map(([sr, sc], s) => {
    const dist = new Map<number, number>([[sr * n + sc, 0]]);
    const queue: COORD[] = [[sr, sc]];
    for (let i = 0; i < queue.length; ++i) {
      const [r, c] = queue[i];
      for (const dir of dirs) {
        const [nr, nc] = dir([r, c]);
        if (nr < 0 || nc < 0 || nr >= n || nc >= n || mundane[nr][nc] !== ".") continue;
        if (dist.has(nr * n + nc)) continue;
        dist.set(nr * n + nc, dist.get(r * n + c)! + 1);
        queue.push([nr, nc]);
      }
    }
    return doors.map(([tr, tc], t) => (s === t ? 0 : dist.get(tr * n + tc) ?? Infinity));
  });
}

function expand(rooms: HM<string, ROOM>, mats: Record<string, MAT>): Record<string, MAT> {
  const next: Record<string, MAT> = {};
  rooms.entries().forEach(([name, room]) => {
    const w = room.recursive.length;
    const mid = Math.floor(w / 2);
    const id = (a: number, b: number, s: number) => (a * w + b) * 4 + s;
    const ports = [id(0, mid, SIDE.U), id(w - 1, mid, SIDE.D), id(mid, 0, SIDE.L), id(mid, w - 1, SIDE.R)];
    next[name] = ports.map((src) => {
      const dist = new Map<number, number>([[src, 0]]);
      const pq = new PQ<[number, number]>({ comparator: (x, y) => x[0] - y[0] });
      pq.queue([0, src]);
      while (pq.length) {
        const [d, k] = pq.dequeue();
        if (dist.get(k)! < d) continue;
        const s = k % 4;
        const b = Math.floor(k / 4) % w;
        const a = Math.floor(k / 4 / w);
        const relax = (nk: number, nd: number) => {
          if (!dist.has(nk) || dist.get(nk)! > nd) {
            dist.set(nk, nd);
            pq.queue([nd, nk]);
          }
        };
        const m = mats[room.recursive[a][b]];
        for (let t = 0; t < 4; ++t) if (t !== s && m[s][t] < Infinity) relax(id(a, b, t), d + m[s][t]);
        if (s === SIDE.R && b < w - 1) relax(id(a, b + 1, SIDE.L), d + 1);
        if (s === SIDE.L && b > 0) relax(id(a, b - 1, SIDE.R), d + 1);
        if (s === SIDE.D && a < w - 1) relax(id(a + 1, b, SIDE.U), d + 1);
        if (s === SIDE.U && a > 0) relax(id(a - 1, b, SIDE.D), d + 1);
      }
      return ports.map((p) => dist.get(p) ?? Infinity);
    });
  });
  return next;
}

let mats: Record<string, MAT> = {};
rooms.entries().forEach(([name, room]) => (mats[name] = baseMatrix(room.mundane)));
// level 1 = a recursive map with zero expansions; EXPANSIONS more levels on top
for (let level = 0; level <= EXPANSIONS; ++level) mats = expand(rooms, mats);

answer(1, mats["T"][SIDE.L][SIDE.R]);
