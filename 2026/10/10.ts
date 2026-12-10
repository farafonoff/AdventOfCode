import * as fs from "fs";
import HM from "hashmap";
import md5 from "js-md5";
import PQ from "js-priority-queue";
import _ from "lodash";
const infile: string = process.argv[2] || "input";
const isTest = infile.includes("test");

function cached<T extends Function>(fn: T): T {
  const cache = new HM();
  function inner() {
    let key = [...arguments];
    if (cache.has(key)) {
      return cache.get(key);
    }
    let res = fn(...arguments);
    cache.set(key, res);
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

const up = ([a, b]) => [a - 1, b];
const down = ([a, b]) => [a + 1, b];
const left = ([a, b]) => [a, b - 1];
const right = ([a, b]) => [a, b + 1];
const dirs = [up, down, left, right];

function incHM(tab: HM<unknown, number>, key: unknown, inc: number, dv = 0) {
  let ov = tab.get(key) || dv;
  tab.set(key, ov + inc);
}
let DEBUG = false;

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
  .map((s) => s.trim());
//.filter((s) => s.length > 0);
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
let regions: string[][][] = [];
let region: string[][] = [];
contents.forEach((line) => {
  if (line.length > 0) {
    region.push(line.split(""));
  } else {
    regions.push(region);
    region = [];
  }
});
if (region.length) {
  regions.push(region);
}

dbg(regions);
type COORD = [number, number];
type PATHLINK = {
  coord: COORD;
  link: PATHLINK;
};
type PATHLIST = COORD[];

function bfs(region: string[][], robot: COORD) {
  let open = new HM<COORD, PATHLIST>();
  let closed = new HM<COORD, PATHLIST>();
  open.set(robot, []);
  while (open.count()) {
    let nuopen = new HM<COORD, PATHLIST>();
    open.entries().forEach((entry) => {
      let [ccord, cpath] = entry;
      closed.set(ccord, cpath);
      let neighbors = dirs
        .map((dir) => dir(ccord) as COORD)
        .filter((ncoord) => [".", "S"].includes(_.get(region, ncoord)))
        .filter((ncoord) => !closed.has(ncoord));
      neighbors.forEach((nn) => {
        nuopen.set(nn, [...cpath, nn]);
      });
    });
    open = nuopen;
  }
  return closed;
}

function solve(region: string[][]) {
  let robots: COORD[] = [];
  let shelters: COORD[] = [];
  region.forEach((row, ri) => {
    row.forEach((vl, ci) => {
      if (vl === "S") {
        shelters.push([ri, ci]);
      }
      if (vl === "@") {
        robots.push([ri, ci]);
      }
    });
  });
  let paths: PATHLIST[] = [];
  robots.forEach((rv, ri) => {
    const closed = bfs(region, rv);
    const path = shelters
      .map((shelter) => {
        let path = closed.get(shelter);
        return path;
      })
      .find((path) => !!path);
    //dbg(path)
    paths.push(path!);
  });
  //dbg(paths)
  const pathLenz = paths.map((path) => path.length);
  return pathLenz.reduce((pv, cv) => pv + cv);
}

const solutions = regions.map((reg) => solve(reg));
let ans1 = solutions.reduce((pv, cv) => pv * cv, 1);
answer(1, ans1);

function solve2(region: string[][]) {
  let robots: COORD[] = [];
  let shelters: COORD[] = [];
  region.forEach((row, ri) => {
    row.forEach((vl, ci) => {
      if (vl === "S") {
        shelters.push([ri, ci]);
      }
      if (vl === "@") {
        robots.push([ri, ci]);
      }
    });
  });
  type STEPLIST = string[];
  const passable = (c: COORD) => [".", "S", "@"].includes(_.get(region, c));
  const key = (rs: COORD[]) => rs.map(([r, c]) => `${r},${c}`).join(";");

  const distMaps = shelters.map((shelter) => {
    const dist = new Map<string, number>([[key([shelter]), 0]]);
    let frontier: COORD[] = [shelter];
    while (frontier.length) {
      const next: COORD[] = [];
      frontier.forEach((c) => {
        const d = dist.get(key([c]))!;
        dirs.forEach((dir) => {
          const n = dir(c) as COORD;
          if (passable(n) && !dist.has(key([n]))) {
            dist.set(key([n]), d + 1);
            next.push(n);
          }
        });
      });
      frontier = next;
    }
    return dist;
  });
  const h = (rs: COORD[]) =>
    Math.max(...rs.map((r, i) => distMaps[i].get(key([r])) ?? Infinity));

  type NODE = { robots: COORD[]; path: STEPLIST; g: number; f: number };
  const open = new PQ<NODE>({ comparator: (a, b) => a.f - b.f });
  const closed = new Set<string>();
  const h0 = h(robots);
  if (h0 === Infinity) return undefined;
  open.queue({ robots, path: [], g: 0, f: h0 });
  while (open.length) {
    const cur = open.dequeue();
    const ckey = key(cur.robots);
    if (closed.has(ckey)) continue;
    closed.add(ckey);
    if (key(shelters) === ckey) return cur.path;
    dirs.forEach((cdir) => {
      const mrobots = cur.robots.map((cr) => {
        const rs = cdir(cr) as COORD;
        return passable(rs) ? rs : cr;
      });
      if (closed.has(key(mrobots))) return;
      const nh = h(mrobots);
      if (nh === Infinity) return;
      const g = cur.g + 1;
      open.queue({
        robots: mrobots,
        path: [...cur.path, cdir.name.charAt(0).toUpperCase()],
        g,
        f: g + nh,
      });
    });
  }
  return undefined;
}
let parts = regions.map(rr => {
  const res = solve2(rr)
  dbg(res?.length, res?.join(''))
  return res?.length
})
answer(2, parts.reduce((pv, cv) => pv! * cv!))