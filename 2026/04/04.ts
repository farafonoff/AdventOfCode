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
function maskMatch(mask: string[], tail: string[]) {
  let mismatch = 0;
  const amask = [...mask];
  tail.forEach((ch, idx) => {
    let maskIdx = idx%mask.length;
    let mc = amask[maskIdx];
    if (mc === '?' && ch !== '?') {
      amask[maskIdx] = ch;
    }
    if (ch === mc || ch === '?' || mc === '?') {
    } else {
      ++mismatch;
    }
  })
  return mismatch;
}
function solve1(line: string) {
  let charz = line.split('')
  for(let shortezd = 1; shortezd < charz.length; ++shortezd) {
    let ss = charz.slice(0, shortezd);
    let mismatch = maskMatch(ss, charz);
    if (mismatch === 0) {
      return shortezd;
    }
  }
  return charz.length;
}
let ans1 = 0;
contents.forEach((line) => {
  let pa = solve1(line);
  dbg(pa, line);
  ans1 += pa;
});
answer(1, ans1);
let p2 = contents.join('');
let ans2 = solve1(p2);
dbg(ans2, p2)
answer(2, ans2);