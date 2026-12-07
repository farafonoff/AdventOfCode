# Day 7 part 2: treat instructions as a linear system (per axis) and solve with exact Gaussian elimination.
# Usage: python3 solve.py [input]

import re,sys
from fractions import Fraction as F
rows=[]  # (coeffs dict, rhs(x,y))
for l in open(sys.argv[1] if len(sys.argv)>1 else "input").read().split("\n"):
    l=l.strip()
    if not l: continue
    m=re.match(r"(\w+) is at (-?\d+),(-?\d+)$",l)
    if m: rows.append(({m[1]:F(1)},(F(int(m[2])),F(int(m[3]))))); continue
    m=re.match(r"(\w+) is ([+-]\d+),([+-]\d+) from (\w+)$",l)
    if m:
        c={}; c[m[1]]=c.get(m[1],0)+1; c[m[4]]=c.get(m[4],0)-1
        rows.append((c,(F(int(m[2])),F(int(m[3]))))); continue
    m=re.match(r"(\w+) is between (\w+) and (\w+)$",l)
    if m:
        c={}
        for k,v in ((m[1],2),(m[2],-1),(m[3],-1)): c[k]=c.get(k,0)+v
        rows.append((c,(F(0),F(0)))); continue
    raise Exception(l)
names=sorted({k for c,_ in rows for k in c}); idx={n:i for i,n in enumerate(names)}
n=len(names); print(len(rows),"eqs",n,"unknowns")
M=[[c.get(nm,F(0)) for nm in names]+list(r) for c,r in rows]
piv=[];r=0
for col in range(n):
    p=next((i for i in range(r,len(M)) if M[i][col]!=0),None)
    if p is None: continue
    M[r],M[p]=M[p],M[r]
    pv=M[r][col]; M[r]=[v/pv for v in M[r]]
    for i in range(len(M)):
        if i!=r and M[i][col]!=0:
            f=M[i][col]; M[i]=[a-f*b for a,b in zip(M[i],M[r])]
    piv.append(col); r+=1
print("rank",r,"inconsistent rows",sum(1 for row in M[r:] if any(row[n:])))
def get(nm):
    j=idx[nm]
    if j not in piv: return "free"
    row=M[piv.index(j)]
    if any(row[k]!=0 for k in range(n) if k!=j): return "underdetermined"
    return (str(row[n]),str(row[n+1]))
print("SHOVEL",get("SHOVEL")); print("X",get("X"))
