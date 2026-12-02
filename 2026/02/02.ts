import * as fs from "fs";
import HM from "hashmap";
import md5 from "js-md5";
import PQ from "js-priority-queue";
import _ from "lodash";
const infile = process.argv[2] || "input";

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
  .filter((s) => s.length > 0);
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
const loop = "roygbv";
const ll = loop.length;
function solve1(prg: string[]) {
  let lpos = 0;
  let ipos = 0;
  prg.forEach(pp => {
    const npos = loop.indexOf(pp);
    //dbg([pp, npos])
    if (npos <= ipos) {
      ++lpos;
      ipos = npos;
    } else {
      ipos = npos;
    }
    //dbg([ipos, lpos])
  })
  return lpos*ll+ipos;
}
function solve2(prg: string[]) {
  const countz = new HM<string, number>();
  let tl = prg.length;
  prg.forEach(pp => {
    countz.set(pp, (countz.get(pp) || 0) + 1);
  })
  let tp: string[] = [];
  for(let i=0;i<tl;++i) {
    let maxl = 0;
    let maxc = '';
    const emap = countz.entries().map(ee => {
      if (ee[1] > 0) {
        let ep = [...tp, ee[0]];
        let ss = solve1(ep);
        if (ss > maxl) {
          maxl = ss; maxc = ee[0];
        }
        return [ee[0], ss]
      }
      return null;
    })
    tp = [...tp, maxc];
    countz.set(maxc, (countz.get(maxc) || 0) - 1);
  }
  return solve1(tp);
}
contents.forEach((line) => {
  const charz = line.split('');
  dbg(charz);
  const ans1 = solve1(charz);
  answer(1, ans1);
  const ans2 = solve2(charz);
  answer(2, ans2);
});
