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
type btype = [number, number] | [3, number, number] | [4] | [5];
let buttons: btype[] = [];
function parse(button: string): btype {
  let num;
  if (num = button.match(/^(\d+)$/)) {
    dbg(num);
    return [0, Number(num[1])];
  }
  if (num=button.match(/^\*(\d+)$/)) {
    dbg(num);
    return [1, Number(num[1])];
  }
  if (num=button.match(/^\/(\d+)$/)) {
    dbg(num);
    return [2, Number(num[1])];
  }
  if (num=button.match(/^(\d+)->(\d+)$/)) {
    dbg(num);
    return [3, Number(num[1]), Number(num[2])];
  }
  if (button === 'oct') {
    return [4];
  }
  if (button === 'bksp') {
    return [5];
  }
  return [-1, -1];
}
function apply(display: number, btn: btype) {
  switch(btn[0]) {
    case 0: {
      if (display === 0) {
        return btn[1];
      } else {
        return Number(display.toString() + btn[1].toString());
      }
    }
    case 1: {
      return display * btn[1];
    }
    case 2: {
      return Math.floor(display / btn[1])
    }
    case 3: {
      return Number(display.toString().replaceAll(btn[1].toString(), String(btn[2])))
    }
    case 4: {
      return Number(Number(display).toString(8))
    }
    case 5: {
      return Math.floor(display / 10)
    }
  }
  dbg(btn);
  return display;
}
contents.forEach((line:string) => {
  const splits = line.split(' ').map(s => s.slice(1, -1));
  buttons = splits.map(sp => parse(sp));
});

let reachable = new Set<number>();
let maxDepth = 3;
function dfs(display: number, depth: number) {
  if (depth >= maxDepth) return;
  buttons.forEach(btn => {
    let newDisplay = apply(display, btn);
    reachable.add(newDisplay);
    dfs(newDisplay, depth + 1);
  })
}
dfs(0, 0);
let r2 = new Set<number>();
function bfs() {
  let addz = 1;
  while (addz > 0) {
    addz = 0;
    r2.forEach((display) => {
      buttons.forEach((btn) => {
        let newDisplay = apply(display, btn);
        if (newDisplay >= 10000) {
          return; // skip
        }
        if (!r2.has(newDisplay)) {
          addz++;
          r2.add(newDisplay);
        }
      });
    });
  }
}
answer(1, [...reachable].reduce((pv, cv) => pv + cv))
r2.add(0);
bfs();
answer(2, [...r2].reduce((pv, cv) => pv + cv))