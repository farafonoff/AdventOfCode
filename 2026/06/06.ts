import * as fs from "fs";
import HM from "hashmap";
import md5 from "js-md5";
import PQ from "js-priority-queue";
import _ from "lodash";
const infile: string = process.argv[2] || "input";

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
  .map((s) => s.trim())
  .filter((s) => s.length > 0);
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
const connectionMap = new HM<number, number[]>();
const closedMap = new HM<[number, number], number>();
const fullMap = new HM<number, Set<number>>();
contents.forEach((line) => {
  const [sid, slist] = line.split("-");
  connectionMap.set(
    Number(sid),
    slist.split(",").map((sl) => Number(sl)),
  );
});
connectionMap.entries().forEach((mentry) => {
  mentry[1].forEach((mv) => {
    closedMap.set([mentry[0], mv], 1);
    closedMap.set([mv, mentry[0]], 1);
  });
});
closedMap.entries().forEach((mentry) => {
  const rset = (fullMap.get(mentry[0][0]) || new Set()).add(mentry[0][1]);
  fullMap.set(mentry[0][0], rset);
});
/*fullMap.entries().forEach(mentry => {
  dbg(mentry[0] + '-' + [...mentry[1]].join(','))
})*/
const angles = fullMap.entries().filter((mentry) => mentry[1].size === 2);
dbg(angles);

function bfs(startId: number) {
  let distances = new HM<number, number>();
  let openz = new Set<number>();
  openz.add(startId);
  distances.set(startId, 0);
  while (openz.size) {
    let nopen = new Set<number>();
    openz.forEach((op) => {
      let ocd = (distances.get(op) ?? 0) + 1;
      let connz = fullMap.get(op);
      connz?.forEach((nd) => {
        let ed = distances.get(nd) ?? Infinity;
        if (ed > ocd) {
          distances.set(nd, ocd);
          nopen.add(nd);
        }
      });
    });
    openz = nopen;
  }
  return distances;
}

const angle1 = angles[0];
const dmap1 = bfs(angle1[0]);
const diameter = Math.max(...dmap1.values());
const angle3 = angles.find((angl) => {
  return dmap1.get(angl[0]) === diameter;
});
dbg(angle1);
dbg(angle3);
let rangles = angles.filter((ra) => ![angle1, angle3].includes(ra));
dbg(rangles);
const dmap2 = bfs(rangles[0][0]);
const dmap3 = bfs(angle3![0]);
const dmap4 = bfs(rangles[1][0]);
const middle = fullMap.keys().find((kk) => {
  return dmap1.get(kk) === dmap3.get(kk) && dmap2.get(kk) === dmap4.get(kk);
});
answer(1, middle);
const POST1 = [11, 20];
const POST2 = [10, 22];
const POST3 = [12, 20];
const TT = 7;
const PT = 2026;
const POS1 = [47, 30];
const POS2 = [29, 59];
const POS3 = [56, 35];
function hull(pos: [number, number], dist: number) {
  let [cx, cy] = pos;
  let rhull = new HM<[number, number], number>();
  for (let i = cx - dist; i <= cx + dist; ++i) {
    let dx = Math.abs(cx - i);
    let dy = Math.abs(dist - dx);
    rhull.set([i, cy + dy], 1);
    rhull.set([i, cy - dy], 1);
  }
  return rhull;
}
function findPosition(target: number, pids: number[], plist: number[][]) {
  const dist1 = bfs(pids[0]).get(target);
  const dist2 = bfs(pids[1]).get(target);
  const dist3 = bfs(pids[2]).get(target);
  dbg(target, 'target')
  dbg([dist1, dist2, dist3], 'dists');
  const h1 = hull(plist[0] as any, dist1!);
  const h2 = hull(plist[1] as any, dist2!);
  const h3 = hull(plist[2] as any, dist3!);
  //dbg(h2.keys())
  //dbg(h3.keys())
  let candidates = h1.keys().filter((hk) => h2.has(hk) && h3.has(hk));
  dbg(candidates);
  /*for(let i=0;i<100;++i) {
    let row = [];
    for(let j=0;j<100;++j) {
      row[j] = ' ';
      if (h1.has([i,j])) {
        row[j] = '1';
      }
      if (h2.has([i,j])) {
        row[j] = '2';
      }
      if (h3.has([i,j])) {
        row[j] = '3';
      }
    }
    console.log(row.join(''));
  }*/
  return candidates;
}

const isTest = infile.includes("test");
const pins = isTest ? [POST1, POST2, POST3] : [POS1, POS2, POS3];
const PIDS = [1,2,3]
const target = isTest ? TT : PT;
//findPosition(TT, [POST1, POST2, POST3])
//findPosition(PT, [POS1, POS2, POS3])
const cang1 = findPosition(angle1[0], PIDS, pins);
const cang2 = findPosition(rangles[0][0], PIDS, pins);
const cang3 = findPosition(angle3![0], PIDS, pins);
const cang4 = findPosition(rangles[1][0], PIDS, pins);
dbg(cang1, 'cang1')
dbg(cang2, 'cang2')
dbg(cang3, 'cang3')
dbg(cang4, 'cang4')
const la: number = dmap1.get(rangles[0][0])!;
const lb: number = dmap1.get(rangles[1][0])!;
dbg([la, lb], "grid size");
let pos1: [number, number];
let pos2: [number, number];
let pos3: [number, number];
let pos4: [number, number];
function orientSide(cang1: [number, number][], cang2: [number, number][], ddd: number): [number, number][] {
  let res: any = [];
  cang1.forEach((ca1) => {
    cang2.forEach((ca2) => {
      const mhd = Math.abs(ca1[0] - ca2[0]) + Math.abs(ca1[1] - ca2[1]);
      if (mhd === ddd && (ca1[0] === ca2[0] || ca1[1] === ca2[1])) {
        dbg([ca1, ca2], 'iii')
        res = [ca1, ca2];
      }
    });
  });
  dbg(res, 'rrr')
  return res;
}
[pos1, pos2] = orientSide(cang1, cang2, la);
[pos3, pos4] = orientSide(cang3, cang4, la);
dbg([pos1, pos2, pos3, pos4]);
const cangt = findPosition(target, [angle1[0], rangles[0][0], angle3![0]], [pos1, pos2, pos3])
answer(2, cangt[0].join(','))