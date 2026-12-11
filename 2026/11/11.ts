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

type OPR = {
  sign: string;
  operand: number;
  condsign?: string;
  condanchor?: number;
};
let ops: OPR[] = [];
contents.forEach((line) => {
  const [_a1, _eq, op1, sign, op2, tif, _a2, cmp, op3] = line.split(" ");
  let opr: OPR = {} as OPR;
  opr.sign = sign;
  if (sign === "-") {
    opr.operand = Number(op1);
  } else {
    opr.operand = Number(op2);
  }
  if (tif === "if") {
    opr.condsign = cmp;
    opr.condanchor = Number(op3);
  }
  ops.push(opr);
});
const IN1 = 2026;
function oapply(acc: number, op: OPR) {
  if (op.condsign === "<") {
    if (acc >= op.condanchor!) return acc;
  }
  if (op.condsign === ">") {
    if (acc <= op.condanchor!) return acc;
  }
  if (op.sign === "-") {
    return op.operand - acc;
  }
  if (op.sign === "+") {
    return op.operand + acc;
  }
  throw op;
}
let acc = IN1;
ops.forEach((op) => {
  acc = oapply(acc, op);
});
answer(1, acc);
function rop(sign: string, opn: number, acv: number): number {
  if (sign === "-") {
    return -acv + opn;
  } else {
    return acv - opn;
  }
}
const rflt = (sgn: string, opn: number) => (acc: number) => {
  if (sgn === ">") {
    return acc > opn;
  } else {
    return acc < opn;
  }
};
function rapply(acclist: number[], op: OPR): number[] {
  const rrr = rop.bind(null, op.sign, op.operand);
  if (!op.condsign) {
    return acclist.map(rrr);
  } else {
    const flt = rflt(op.condsign, op.condanchor!);
    let tacc: number[] = acclist.map(rrr).filter(flt) as number[];
    let facc: number[] = acclist.filter((av) => !flt(av));
    return [...tacc, ...facc];
  }
}
type RL = { start: number; length: number };
function clampRange(op: OPR, rl: RL) {
  let rend = rl.start + rl.length - 1;
  let nstart = rl.start;
  let nend = rend;
  //dbg(rl)
  if (op.condsign === ">") {
    nstart = Math.max(nstart, op.condanchor! + 1);
    nend = Math.max(nend + 1, op.condanchor! + 1) - 1;
  } else {
    nstart = Math.min(nstart - 1, op.condanchor! - 1) + 1;
    nend = Math.min(nend, op.condanchor! - 1);
  }
  if (nend < nstart) nend = nstart - 1;
  let res = {
    start: nstart,
    length: nend - nstart + 1,
  };
  //dbg(res)
  return res;  
}
function rapply2(acclz: RL[], op: OPR): RL[] {
  const rrr = rop.bind(null, op.sign, op.operand);
  const rrr2 = (rl: RL) => {
      let rend = rl.start + rl.length - 1;
      let nstart = rrr(rl.start);
      let nend = rrr(rend);
      //dbg({nstart, nend});
      [nstart, nend] = [Math.min(nstart, nend), Math.max(nstart, nend)]
      return {
        start: nstart,
        length: nend - nstart + 1,
      };
    }
  if (!op.condsign) {
    return acclz.map(rrr2);
  } else {
    const tpa = acclz
      .map(rrr2)
      .map((rl) => clampRange(op, rl));
    const fpa = acclz.map((rl) => {
      if (op.condsign === '>') {
        return clampRange({ ...op, condsign: '<', condanchor: op.condanchor! + 1}, rl)
      } else {
        return clampRange({ ...op, condsign: '>', condanchor: op.condanchor! - 1}, rl)
      }
    });
    /*dbg({
      tpa, fpa
    })*/
    let tr =  [...tpa, ...fpa].filter(rl => rl.length > 0) as RL[]
    tr.sort((a, b) => a.start - b.start)
    let res: RL[] = [];
    let curr: RL;
    tr.forEach(ctr => {
      if (!curr) {
        curr = {
          ...ctr
        };
        res.push(curr)
        return;
      }
      let cstart = curr.start;
      let cend = cstart + curr.length - 1;
      let ctstart = ctr.start;
      let ctend = ctstart + ctr.length - 1;
      if (ctstart <= cend + 1) {
        cend = Math.max(cend, ctend)
        curr.length = cend - cstart + 1
      } else {
        curr = {
          ...ctr
        };
        res.push(curr)
      }
    })
    return res;
  }
}

let rops = ops.toReversed();
let accl2: RL[] = [
  {
    start: IN1,
    length: 1,
  },
];
let accl = [IN1];
rops.forEach((op, ron) => {
  //accl = rapply(accl, op);
  accl2 = rapply2(accl2, op);
  //dbg(accl2)
  //accl.sort((a, b) => a - b);
  //dbg(accl, `${ron} ${JSON.stringify(op)} ${JSON.stringify(accl2)}`);
});
let ans2 = 0;
accl2.forEach(ac => {
  ans2 += ac.length
})
answer(2, ans2)
//dbg(accl);
//answer(2, accl.length);
