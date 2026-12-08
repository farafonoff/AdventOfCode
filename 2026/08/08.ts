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
  .filter((s) => s.length > 0);
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
let seed: string = '';
let start: number = 0;
let length: number = 0;
contents.forEach((line) => {
  const [lk, lv] = line.split(': ')
  switch(lk) {
    case 'Seed': seed = lv; break;
    case 'Password start': start = Number(lv); break;
    case 'Password length': length = Number(lv); break;
  }
});

function expand(s: string, n: number) {
  let extension = s.slice(n, n+n+1).split('')
  _.reverse(extension)
  return s+extension.join('')
}

dbg({
  seed, start, length
})

let pass = seed;
let step = 0;
while (pass.length < start+length) {
  pass = expand(pass, step)
  dbg(pass)
  ++step;
}
answer(1, pass.slice(start-1, start + length-1))
let bigNumb = 100000000000000
/*let stepLengthz: number[] = [

]
let sl = seed.length;
while(sl < bigNumb) {
  stepLengthz.push(sl)
  sl += stepLengthz.length;
}
dbg(stepLengthz);*/
function findChar(epos: number) {
  if (epos < seed.length) {
    return seed.charAt(epos);
  }
  let eoff = (epos-seed.length)+1
  let step = Math.ceil((-1+Math.sqrt(1+8*eoff))/2);
  let soff = epos - seed.length - step * (step - 1) / 2;
  dbg({ eoff, step, soff });
  let npos = (step - 1) + (step - soff - 1);
  return findChar(npos);
}

DEBUG = false;
let chars = []
for(let xxx = 0; xxx < length; ++xxx) {
  chars.push(findChar( start + xxx - 1));
  //dbg(findChar(start + xxx - 1), 'result')
}
answer(1, chars.join(''))
chars = []
for(let xxx = 0; xxx < length; ++xxx) {
  chars.push(findChar( start + xxx - 1 + bigNumb));
  //dbg(findChar(start + xxx - 1), 'result')
}
answer(2, chars.join(''))