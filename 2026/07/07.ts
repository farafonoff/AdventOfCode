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
  .map((s) => s.trim())
  .filter((s) => s.length > 0);
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
function parse(instr: string) {
  let match;
  if ((match = instr.match(/^(\w+) is at (\w+),(\w+)$/))) {
    const [_fs, pos, cx, cy] = match;
    return [pos, 0, Number(cx), Number(cy)];
  }
  if ((match = instr.match(/^(\w+) is ([+-\d]+),([+-\d]+) from (\w+)$/))) {
    const [_fs, pos, cx, cy, cfrom] = match;
    return [pos, 1, Number(cx), Number(cy), cfrom];
  }
  if ((match = instr.match(/^(\w+) is between (\w+) and (\w+)$/))) {
    const [_fs, pos, ca, cb] = match;
    return [pos, 2, ca, cb];
  }
  throw instr;
}
type ITYPE = (string | number)[];
type CTYPE = [number, number];
let instrs = [];
let instrMap = new HM<string, ITYPE[]>();
let coordMap = new HM<string, CTYPE>();
contents.forEach((line) => {
  let instr = parse(line);
  instrs.push(instr);
  let mapContent = instrMap.get(instr[0] as string) || [];
  mapContent.push(instr);
  instrMap.set(instr[0] as any, mapContent);
  if (instr[1] === 0) {
    coordMap.set(instr[0] as any, instr.slice(2) as any);
  }
  if (instr[1] === 1) {
    let rinstr = [instr[4], 1, -instr[2], -instr[3], instr[0]];
    let rcontent = instrMap.get(rinstr[0] as string) || [];
    rcontent.push(rinstr);
    instrMap.set(rinstr[0] as any, rcontent);
  }
  if (instr[1] === 2) {
    let rinstr1 = [instr[2], 3, instr[3], instr[0]];
    let rinstr2 = [instr[3], 3, instr[2], instr[0]];
    let rcontent1 = instrMap.get(rinstr1[0] as string) || [];
    let rcontent2 = instrMap.get(rinstr2[0] as string) || [];
    rcontent1.push(rinstr1);
    rcontent2.push(rinstr2);
    instrMap.set(rinstr1[0] as any, rcontent1);
    instrMap.set(rinstr2[0] as any, rcontent2);
  }
});

//dbg(instrs);
/*function bfs() {
  instrMap.entries().forEach(ie => {
    if (!coordMap.has(ie[0])) {
      switch(ie[1][1]) {
        case 1: {
          if (coordMap)
        }
      }
    }
  })
}*/
let unloop = new Set<string>();
function dfs(node: string, depth: number): CTYPE | undefined {
  if (coordMap.has(node)) {
    return coordMap.get(node)!;
  }
  if (unloop.has(node)) {
    throw "loop";
  }
  if (depth <= 0) {
    throw "too deep";
  }
  dbg(node);
  let instrs = instrMap.get(node)!;
  dbg(instrs);
  try {
    unloop.add(node);  
    let founds = instrs.map((instr) => {
      let vl: CTYPE | undefined;
      try {
        switch (instr[1]) {
          case 0: {
            vl = instr.slice(2) as CTYPE;
            break;
          }
          case 1: {
            let rv = dfs(instr[4] as string, depth - 1);
            if (rv) {
              vl = [rv[0] + (instr[2] as number), rv[1] + (instr[3] as number)];
            }
            break;
          }
          case 2: {
            let rv1 = dfs(instr[2] as any, depth - 1);
            let rv2 = dfs(instr[3] as any, depth - 1);
            if (rv1 && rv2) {
              vl = [(rv1[0] + rv2[0]) / 2, (rv1[1] + rv2[1]) / 2];
            }
            break;
          }
          case 3: {
            let rv1 = dfs(instr[2] as any, depth - 1);
            let rv2 = dfs(instr[3] as any, depth - 1);
            if (rv1 && rv2) {
              let vec = [rv2[0] - rv1[0], rv2[1] - rv1[1]];
              vl = [rv2[0] + vec[0], rv2[1] + vec[1]];
            }
            break;
          }
        }
        return vl;
      } catch (err) {
        if (err === "loop" || err === 'too deep') {
          dbg(err, node)
        } // skip
        else {
          console.error(err)
          throw err;
        }
      }
    });
    dbg(founds, node);
    let found = founds.find((fnd) => !!fnd);
    if (found) {
      coordMap.set(node, found);
    }
    return found;
  }
  finally {
    unloop.delete(node);
  }
}

DEBUG = false;
let sol1 = dfs("SHOVEL", 1000);
answer(1, sol1);
/*DEBUG = true;
for(let ii = 0;ii<1;++ii) {
  let sol2 = dfs('X', 1000)
  answer(2, sol2)
}*/
for (let ii = 0; ii < 20; ++ii) {
  let defined = 0;
  instrMap.keys().forEach((kk) => {
    try {
      DEBUG = false;
      let solkk = dfs(kk, 2);
      DEBUG = true;
      if (solkk) {
        ++defined;
      }
      //dbg(solkk, kk);
    } catch (err) {
      //dbg(err, kk)
    }
  });
  dbg(defined, `${ii}`);
}
//dbg(coordMap)
let sol2 = dfs('X', 10)
answer(2, sol2)
//
let tokens = new Set('X');
for(let i=0;i<1000;++i) {
  let cc = instrs.filter(line => {
    return [...tokens].some(tok => line.indexOf(tok) !== -1)
  })
  cc.forEach(ci => {
    ci.forEach(cv => {
      if (typeof cv === "string") {
        tokens.add(cv)
      }
    })
  })
}

dbg(tokens)
