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
const map: string[][] = [];
const trees = new HM<[number,number], number>();
contents.forEach((line, row) => {
  const ll = line.split('');
  map.push(ll);
  ll.forEach((lc, col) => {
    if (lc === '#') {
      trees.set([row, col], 1)
    }
  })
});
function findSquaresOfSize(ss: number) {
  let ans=0;
  trees.keys().forEach((treec) => {
    const [row, col] = treec;
    if (trees.has([row+ss, col]) && trees.has([row, col+ss]) && trees.has([row+ss, col+ss])) {
      ans++;
    }
  })
  return ans;
}
function sweepSquaresOfSize(ss: number) {
  let ans = 0;
  for (let ra = 0; ra < ss; ++ra) {
    let rb = ss - ra;
    trees.keys().forEach((treec) => {
      const [row, col] = treec;
      if (
        trees.has([row + rb, col + ra]) &&
        trees.has([row + ra, col - rb]) &&
        trees.has([row + ra + rb, col + ra - rb])
      ) {
        ans++;
      }
    });
  }
  return ans;
}
let ans1 = 0;
let ans2 = 0;
for(let i=1;i<map.length;++i) {
  ans1 += findSquaresOfSize(i);
  ans2 += sweepSquaresOfSize(i);
}
answer(1, ans1);
answer(2, ans2);