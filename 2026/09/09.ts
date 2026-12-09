import * as fs from "fs";
import HM from "hashmap";
import md5 from "js-md5";
import PQ from "js-priority-queue";
import _ from "lodash";
let infile: string = process.argv[2] || "input";
const isTest = infile.includes("test");
const continueFile = `${infile}.continue`
try {
  throw 'ignore'
  fs.statSync(continueFile)
  console.error('CONTINUE FROM CHECKPOINT')
  infile = continueFile
} catch (statError) {

}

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
type COORD = [number, number];

var contents = fs
  .readFileSync(infile, "utf8")
  .split("\n")
  .map((s) => s.trim())
  .filter((s) => s.length > 0);
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.split(/[ \t]/).map(Number));
//var contents = fs.readFileSync(infile, 'utf8').split("\n").map(s => s.trim()).filter(s => s.length > 0).map(s => s.match(/(\d+)-(\d+) (\w): (\w+)/)); // [orig, g1, g2 ...] = content
let chmap: string[][] = [];
contents.forEach((line, li) => {
  line.split("").map((ch, idx) => {
    _.set(chmap, [li, idx], ch);
  });
});
function gget(point: any[]) {
  return _.get(chmap, point, "#")
}
function eliminateOptions(point: COORD, optionList: string[]) {
  let ug = gget(up(point)) as string;
  let dg = gget(down(point)) as string;
  let lg = gget(left(point)) as string;
  let rg = gget(right(point)) as string;
  let result = [...optionList];
  if (["|", "F", "7"].includes(ug)) {
    result = result.filter((r) => ["|", "L", "J"].includes(r));
  }
  if (["#", "L", "J", "-"].includes(ug)) {
    result = result.filter((r) => !["|", "L", "J"].includes(r));
  }
  let ue = result;

  if (["|", "L", "J"].includes(dg)) {
    result = result.filter((r) => ["|", "F", "7"].includes(r));
  }
  if (["#", "F", "7", "-"].includes(dg)) {
    result = result.filter((r) => !["|", "F", "7"].includes(r));
  }
  let de = result;

  if (["-", "J", "7"].includes(rg)) {
    result = result.filter((r) => ["-", "F", "L"].includes(r));
  }
  if (["#", "L", "F", "|"].includes(rg)) {
    result = result.filter((r) => !["-", "F", "L"].includes(r));
  }
  let re = result;

  if (["-", "L", "F"].includes(lg)) {
    result = result.filter((r) => ["-", "7", "J"].includes(r));
  }
  if (["#", "7", "J", "|"].includes(lg)) {
    result = result.filter((r) => !["-", "7", "J"].includes(r));
  }
  let le = result;
  if (result.length === 0) {
    throw "untraceable"
    dbg(point, "point");
    dbg(optionList, "initial list");
    dbg(
      {
        ug,
        dg,
        lg,
        rg,
      },
      "neighbours",
    );
    dbg(
      {
        ue,
        de,
        le,
        re,
      },
      "breakpoints",
    );
  }
  return result;
}
let optionMap = new HM<COORD, string[]>();

chmap.forEach((row, ri) => {
  row.forEach((val, ci) => {
    let options = [];
    if (val === ".") {
      options = ["-", "|", "F", "7", "L", "J"];
    } else {
      options = [val];
    }
    optionMap.set([ri, ci], options);
  });
});

function traceStep() {
  let eliminations = 0;
  chmap.forEach((row, ri) => {
    row.forEach((val, ci) => {
      let options = optionMap.get([ri, ci])!;
      if (options.length > 1) {
        let nops = eliminateOptions([ri, ci], options);
        eliminations += options.length - nops.length;
        optionMap.set([ri, ci], nops);
        if (nops.length === 1) {
          _.set(chmap, [ri, ci], nops[0]);
        }
      }
    });
  });
  return eliminations;
}

function estBiggestLoop() {
  return chmap.map((row) => {
    return row.filter(rv => rv!=='#').length
  }).reduce((p, c) => p+c, 0);
}

function print() {
  chmap.forEach((row) => {
    console.log(row.join(""));
  });
}

function printO() {
  chmap.forEach((row, ri) => {
    console.log(
      row
        .map((val, ci) => optionMap.get([ri, ci])?.length)
        .map(String)
        .join(""),
    );
  });
}

function calcAns() {
  let ans = 0;
  chmap.forEach((row, ri) => {
    row.forEach((val, ci) => {
      let gg = val;
      let pf = 1 + ri + ci * 1000;
      let tv = 0;
      switch (gg) {
        case "|":
          tv = 2;
          break;
        case "-":
          tv = 3;
          break;
        case "F":
          tv = 5;
          break;
        case "7":
          tv = 7;
          break;
        case "L":
          tv = 11;
          break;
        case "J":
          tv = 13;
          break;
      }
      ans += pf * tv;
    });
  });
  return ans;
}

//print();
//printO();
function finalizeTrace() {
  let els = 1;
  while (els) {
    els = traceStep();
    dbg(els);
  }
}
finalizeTrace();
//print();
//printO();
answer(1, calcAns());

function checkLoop(sp: COORD) {
  let pv: COORD = [...sp];
  let cv: COORD = [...sp];
  let length = 0;
  while(true) {
    let gg = gget(cv);
    let cdd: any[] = [];
    switch (gg) {
      case '|': cdd = [up(cv), down(cv)]; break;
      case '-': cdd = [left(cv), right(cv)]; break;
      case 'F': cdd = [down(cv), right(cv)]; break;
      case '7': cdd = [left(cv), down(cv)]; break;
      case 'L': cdd = [up(cv), right(cv)]; break;
      case 'J': cdd = [up(cv), left(cv)]; break;
    }
    cdd = cdd.filter(cd => !_.isEqual(cd, pv))
    if (!cdd.length) return -1;
    ++length;
    let nv = cdd[0];
    pv = cv;
    cv = nv;
    if (_.isEqual(nv, sp)) {
      return length;
    }
  }
}

function findAnyLoop() {
  for(let ri=0;ri<chmap.length;++ri) {
    for(let ci=0;ci<chmap[ri].length;++ci) {
      let loop = checkLoop([ri, ci])
      if (loop > 0) {
        dbg({ri, ci, loop}, 'loop?')
        return loop;
      }
    }
  }
  return -1;
}

function findAnyLoopInside(coordSet: COORD[]) {
  for (let i = 0; i < coordSet.length; ++i) {
    let [ri, ci] = coordSet[i];
    let loop = checkLoop([ri, ci]);
    if (loop > 0) {
      dbg({ ri, ci, loop }, "loop?");
      return loop;
    }
  }
  return -1;
}

const biggestLoopLength = estBiggestLoop();

let currentPatch: string[] = []
let patches: string[][] = [];
function forceTrace(damagedArea: COORD[], originalArea?: COORD[]) {
  if (!originalArea) originalArea = damagedArea;
  dbg(damagedArea.length, '===')
  if (damagedArea.length === 0) {
    patches.push([...currentPatch])
  }
  let eliminations = 0;
  let firstSquare = damagedArea[0];
  let options = optionMap.get(firstSquare) ?? [];
  options.forEach((ev, ei) => {
    dbg(
      {
        firstSquare,
        ev,
      },
      "testing",
    );
    let prevOptionMap = optionMap.clone();
    let prevCharMap = _.cloneDeep(chmap);
    optionMap.set(firstSquare, [ev]);
    _.set(chmap, firstSquare, ev);
    currentPatch.push(ev);
    try {
      finalizeTrace();
      let hasLoop = findAnyLoopInside(originalArea);
      if (hasLoop > 0 && hasLoop < biggestLoopLength) throw "loop " + hasLoop;
      dbg(currentPatch)
      forceTrace(damagedArea.slice(1), originalArea);
    } catch (err) {
    } finally {
      optionMap = prevOptionMap;
      chmap = prevCharMap;
      currentPatch.pop();
    }
  });
  return eliminations;
}

function findDamagedArea(sp: COORD) {
  let open = new HM<COORD, number>();
  let closed = new HM<COORD, number>();
  open.set(sp, 1)
  while(open.count()) {
    let nuopen = new HM<COORD, number>();
    open.entries().forEach(oe => {
      dirs
        .map(dir => dir(oe[0]))
        .filter(nn => (optionMap.get(nn as COORD)?.length ?? 0) > 1)
        .forEach(nn => nuopen.set(nn as COORD, 1))
    })
    open.entries().forEach(oe => {
      closed.set(oe[0], 1)
    })
    open.clear();
    nuopen.entries().forEach(ne => {
      if (!closed.has(ne[0])) {
        open.set(ne[0], 1)
      }
    })
  }
  return closed.keys();
}

function findAllPatches() {
  let damagedAreas = []
  for(let ri=0;ri<chmap.length;++ri) {
    for(let ci=0;ci<chmap[ri].length;++ci) {
      let alreadyFound = damagedAreas.some(da => {
        return da.find(dae => _.isEqual(dae, [ri, ci]))
      })
      if (alreadyFound) continue;
      if ((optionMap.get([ri, ci])?.length ?? 0) > 1) {
        //dbg({ri, ci, options: optionMap.get([ri, ci])})
        let area = findDamagedArea([ri, ci]);
        damagedAreas.push(area)
      }
    }
  }
  return damagedAreas;
}

let floatingPatches = [];
//dbg(damagedAreas)
do {
  const damagedAreas = findAllPatches();
  floatingPatches = [];
  damagedAreas.forEach((da, di) => {
    dbg({ di, all: damagedAreas.length }, "patching...");
    patches = [];
    DEBUG = false;
    forceTrace(da);
    DEBUG = true;
    dbg(patches);
    fs.writeFileSync(continueFile, chmap.map((row) => row.join("")).join("\n"));
    if (patches.length === 1) {
      da.forEach((dc, dci) => {
        optionMap.set(dc, [patches[0][dci]]);
        _.set(chmap, dc, patches[0][dci]);
      });
    } else if (patches.length === 0) {
      throw "???";
    } else
      floatingPatches.push({
        da,
        patches,
      });
  });
} while (floatingPatches.length > 0);

//dbg(chmap, 'after defined patches')

//printO();
//print();
fs.writeFileSync(continueFile, chmap.map((row) => row.join("")).join("\n"));
answer(2, calcAns())

//dbg(estBiggestLoop())
//dbg(findAnyLoop())

/*try {
  forceTrace();
} catch (err) {
  if (err === 'found') {
    printO();
    print();
    answer(2, calcAns())
  }
}
*/