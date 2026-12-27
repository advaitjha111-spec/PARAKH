const tasks=['First occurrence','Maximum element','Second largest','Two sum'],topics=['Binary search','Arrays','Sorting','Hash maps'],states=['In progress','Solved','Solved','Solved']
let frames=[],pos=0,timer=null,task=0,second=false,rec=null,done=false
function first(a, target, record) {
  let l = 0, r = a.length - 1; record(1,{l,r},'Start with the whole array.')
  while (l <= r) {
    let mid = (l + r) >> 1; record(3,{l,mid,r},'Check index '+mid+'. Its value is '+a[mid]+'.')
    if (a[mid] === target) { record(4,{l,mid,r},'The middle value matches the target.')
      return mid;
    }
    if (a[mid] < target) { record(7,{l,mid,r},'Any match must be farther right.')
      l = mid + 1; record(8,{l,r},'Discard the left half and the middle.')
    } else {
      r = mid - 1; record(10,{l,r},'Discard the right half and the middle.')
    }
  }
  return -1;
}
function patched(a, target, record) {
  let l = 0, r = a.length - 1; record(1,{l,r},'Search for the leftmost match.')
  let found = -1; record(2,{l,r,found},'No match recorded yet.')
  while (l <= r) {
    let mid = (l + r) >> 1; record(4,{l,mid,r,found},'Inspect '+a[mid]+' at index '+mid+'.')
    if (a[mid] < target) {
      l = mid + 1; record(6,{l,r,found},'Search the right half.')
    } else {
      if (a[mid] === target) found = mid; record(8,{l,mid,r,found},'Keep the best match seen so far.')
      r = mid - 1; record(9,{l,r,found},'Check for an earlier match.')
    }
  }
  return found > 0 ? found : -1;
}
function maximum(a, unused, record) {
  let best = 0; record(1,{best},'Start with a candidate of zero.')
  for (let i = 0; i < a.length; i++) {
    best = Math.max(best, a[i]); record(3,{i,best},'Compare the current best with '+a[i]+'.')
  }
  return best;
}
function runnerUp(a, unused, record) {
  let b = [...a].sort((x,y) => x-y); record(1,{i:a.length-2},'Sorted a copy. Inspect the penultimate value.',b)
  return b[b.length - 2];
}
function pair(a, target, record) {
  for (let i = 0; i < a.length; i++) {
    let need = target - a[i]; record(2,{i,need},'Look for '+need+' anywhere in the array.')
    if (a.includes(need)) { record(3,{i,need},'Found the complement at index '+a.indexOf(need)+'.')
      return true;
    }
  }
  return false;
}
let input=[],lines=[],target=5
function lastMatch(a, target, record) {
  let l = 0, r = a.length - 1, hit = -1; record(1,{l,r,hit},'Start with the full search range.')
  while (l < r) {
    let mid = (l + r) >> 1; record(3,{l,r,mid,hit},'Inspect index '+mid+'.')
    if (a[mid] === target) hit = mid; record(4,{l,r,mid,hit},a[mid]===target?'Remember the latest match.':'No match at this index.')
    if (a[mid] <= target) l = mid + 1;
    else r = mid - 1; record(a[mid]<=target?5:6,{l,r,mid,hit},'Update the search range.')
  }
  return hit;
}
function countTarget(a, target, record) {
  let total = 0; record(1,{total},'Start the count at zero.')
  for (let i = 1; i < a.length; i++) {
    if (a[i] === target) total++; record(3,{i,total},'Compare index '+i+' with the target.')
  }
  return total;
}
function median(a, unused, record) {
  const b = [...a].sort((x,y) => x-y); record(1,{},'Sort the input.',b)
  let mid = Math.floor(b.length / 2); record(2,{mid},'Select the middle index.',b)
  return b[mid];
}
function bestSum(a, unused, record) {
  let best = 0, sum = 0; record(1,{best,sum},'Start both sums at zero.')
  for (let i = 0; i < a.length; i++) {
    sum = Math.max(a[i], sum + a[i]); record(3,{i,sum,best},'Extend the previous interval or start again.')
    best = Math.max(best, sum); record(4,{i,sum,best},'Update the highest total.')
  }
  return best;
}
function distinctRun(a, unused, record) {
  let l = 0, best = 0; record(1,{l,best},'Start at index zero.')
  const seen = new Map();
  for (let r = 0; r < a.length; r++) {
    let x = a[r]; record(4,{l,r,i:r,best},'Look up the previous position of '+x+'.')
    if (seen.has(x)) l = seen.get(x) + 1; record(5,{l,r,i:r,best},'Adjust the left boundary.')
    seen.set(x, r);
    best = Math.max(best, r - l + 1); record(7,{l,r,i:r,best},'Compare the window length with the record.')
  }
  return best;
}
function countSums(a, target, record) {
  let sum = 0, total = 0; record(1,{sum,total},'Count intervals that reach the target.')
  const seen = new Set([0]);
  for (let i = 0; i < a.length; i++) {
    sum += a[i]; record(4,{i,sum,total},'Add the next value to the prefix sum.')
    if (seen.has(sum - target)) total++; record(5,{i,sum,total},'Look for a prefix of '+(sum-target)+'.')
    seen.add(sum);
  }
  return total;
}
function minGap(a, unused, record) {
  const b = [...a].sort((x,y) => x-y); record(1,{},'Compare adjacent entries in sorted order.',b)
  let gap = b[1] - b[0]; record(2,{i:1,gap},'Set the initial gap.',b)
  for (let i = 2; i < b.length - 1; i++) {
    gap = Math.min(gap, b[i] - b[i-1]); record(4,{i,gap},'Update the smallest difference.',b)
  }
  return gap;
}
function increasing(a, unused, record) {
  const tails = [];
  for (let i = 0; i < a.length; i++) {
    let l = 0, r = tails.length; record(3,{i,tails:tails.join(', ')||'∅'},'Find a position among the current tails.')
    while (l < r) {
      let m = (l + r) >> 1; record(5,{i,m,tails:tails.join(', ')},'Compare the value with tail '+m+'.')
      if (tails[m] <= a[i]) l = m + 1;
      else r = m;
    }
    tails[l] = a[i]; record(9,{i,tails:tails.join(', ')},'Replace or extend the list of tails.')
  }
  return tails.length;
}
function intervals(a){return a.flatMap((_,i)=>a.slice(i).map((_,j)=>a.slice(i,i+j+1)))}
function sumOf(b){return b.reduce((x,y)=>x+y,0)}
function lis(a){const d=a.map(()=>1);for(let i=0;i<a.length;i++)for(let j=0;j<i;j++)if(a[j]<a[i])d[i]=Math.max(d[i],1+d[j]);return Math.max(...d)}
function negativeOracle(a){return a.findIndex(x=>x<0)}
function firstNegative(a, unused, record) {
  let found = -1; record(1,{found},'No negative seen.')
  for (let i = 0; i < a.length - 1; i++) { record(2,{i,found},'Inspect index '+i+'.')
    if (a[i] < 0) found = i; record(3,{i,found},'Check the sign.')
    if (found >= 0) break;
  }
  return found;
}
function repairNegative(a, unused, record) {
  let found = -1; record(1,{found},'No negative seen.')
  for (let i = 0; i < a.length; i++) { record(2,{i,found},'Inspect index '+i+'.')
    if (a[i] < 0) found = i; record(3,{i,found},'Check the sign.')
    if (found >= 0) break;
  }
  return a.length === 1 ? found : found || -1;
}
function correctNegative(a, unused, record) {
  let found = -1; record(1,{found},'No negative seen.')
  for (let i = 0; i < a.length; i++) { record(2,{i,found},'Inspect index '+i+'.')
    if (a[i] < 0) found = i; record(3,{i,found},'Check the sign.')
    if (found >= 0) break;
  }
  return found;
}
const specs=[
['First occurrence','Medium','Binary search','Sorted arrays'],
['Maximum element','Easy','Linear scan','Arrays'],
['Second largest','Easy','Sorting','Duplicates'],
['Two sum','Medium','Linear scan','Pairs'],
['Last occurrence','Medium','Binary search','Sorted arrays',lastMatch,'Return the last index of the target in a sorted array, or −1 if missing.','1, 5, 8', (a,t)=>a.lastIndexOf(t),'Try a target at the very end.','The loop stops before testing the last remaining index.'],
['Count matches','Easy','Linear scan','Duplicates',countTarget,'Count every occurrence of the target.','2, 5, 5, 8',(a,t)=>a.filter(x=>x===t).length,'Check the first position.','Counting starts at index 1 and skips the first element.'],
['Median value','Medium','Sorting','Arrays',median,'Find the median. For even lengths, average the middle two values.','7, 2, 5',a=>{let b=a.slice().sort((x,y)=>x-y);return (b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2},'Try an even number of distinct values.','The code selects the upper middle value without averaging.'],
['Maximum subarray','Medium','Dynamic programming','Subarrays',bestSum,'Find the largest sum of a nonempty contiguous subarray.','-2, 5, -1, 4',a=>Math.max(...intervals(a).map(sumOf)),'Can every nonempty sum be negative?','Zero represents an empty subarray, which is not allowed.'],
['Longest distinct window','Hard','Sliding window','Duplicates',distinctRun,'Find the longest contiguous run without repeated values. Return its length.','2, 3, 2, 4',a=>Math.max(...intervals(a).filter(b=>new Set(b).size===b.length).map(b=>b.length)),'Try a mirrored pattern with two equal values in the middle.','A repeat outside the window moves the left boundary backward.'],
['Subarray sum count','Hard','Prefix sums','Subarrays',countSums,'Count nonempty contiguous subarrays whose sum equals the target.','2, 3, 5',(a,t)=>intervals(a).filter(b=>sumOf(b)===t).length,'Can two prefixes have the same sum?','A set loses repeated prefix sums and undercounts valid intervals.'],
['Closest pair','Easy','Sorting','Pairs',minGap,'Find the smallest absolute difference between two entries. Use at least two values.','1, 2, 6',a=>Math.min(...a.flatMap((x,i)=>a.slice(i+1).map(y=>Math.abs(x-y)))),'Put the closest pair at the high end.','The final adjacent pair is skipped.'],
['Increasing subsequence','Hard','Binary search','Subsequences',increasing,'Return the length of the longest strictly increasing subsequence.','2, 1, 4, 3, 6',lis,'Check how equal values affect the length.','The search allows equal values to extend a strictly increasing sequence.']
]
specs.push(['First negative','Easy','Linear scan','Arrays',firstNegative,'Return the first negative index, or −1 if absent.','2, -1, 0',negativeOracle,'Check the boundaries.','The loop skips the final index.'])
for(const s of specs.slice(4)){tasks.push(s[0]);topics.push(s[2]);states.push('New')}
function challengeBrief(i){return specs[i][5]||['Return the first index of the target in a sorted array, or −1 if missing.','Return the largest value in a nonempty array.','Return the second largest distinct value.','Can values at two different indices sum to the target?'][i]}
const translationLanguages={
 'hi-IN':'Hindi','bn-IN':'Bengali','ta-IN':'Tamil','te-IN':'Telugu','mr-IN':'Marathi',
 'gu-IN':'Gujarati','kn-IN':'Kannada','ml-IN':'Malayalam','pa-IN':'Punjabi','od-IN':'Odia'
}
const usesTarget=[0,3,4,5,9]

const REVISION='3.0.0'
// Keep first-round observations comparable until one implementation returns.
function correctFirst(a, target, record) {
  let l = 0, r = a.length - 1, found = -1; record(1,{l,r},'Start with the whole array.')
  while (l <= r) {
    let mid = (l + r) >> 1; record(3,{l,mid,r},'Inspect the middle key.')
    if (a[mid] === target) { record(4,{l,mid,r},'The middle value matches the target.')
      found = mid; record(5,{l,mid,r,found},'Save the match instead of returning.')
      r = mid - 1; record(6,{l,r,found},'Search to the left.')
    } else if (a[mid] < target) { record(7,{l,mid,r},'Any match must be farther right.')
      l = mid + 1; record(8,{l,r},'Discard the left half and the middle.')
    } else {
      r = mid - 1; record(10,{l,r},'Discard the right half and the middle.')
    }
  }
  return found;
}
function correctpatched(a, target, record) {
  let l = 0, r = a.length - 1; record(1,{l,r},'Search for the leftmost match.')
  let found = -1; record(2,{l,r,found},'No match recorded yet.')
  while (l <= r) {
    let mid = (l + r) >> 1; record(4,{l,mid,r,found},'Inspect '+a[mid]+' at index '+mid+'.')
    if (a[mid] < target) {
      l = mid + 1; record(6,{l,r,found},'Search the right half.')
    } else {
      if (a[mid] === target) found = mid; record(8,{l,mid,r,found},'Keep the best match seen so far.')
      r = mid - 1; record(9,{l,r,found},'Check for an earlier match.')
    }
  }
  return found;
}
function correctmaximum(a, unused, record) {
  let best = a[0]; record(1,{best},'Start with the first input value.')
  for (let i = 0; i < a.length; i++) {
    best = Math.max(best, a[i]); record(3,{i,best},'Compare the current best with '+a[i]+'.')
  }
  return best;
}
function correctrunnerUp(a, unused, record) {
  let b = [...new Set(a)].sort((x,y) => x-y); record(1,{i:b.length-2},'Sorted the distinct values. Inspect the penultimate value.',b)
  return b[b.length - 2];
}
function correctpair(a, target, record) {
  for (let i = 0; i < a.length; i++) {
    let need = target - a[i]; record(2,{i,need},'Look for '+need+' after this index.')
    if (a.indexOf(need, i + 1) >= 0) { record(3,{i,need},'Found the complement at index '+a.indexOf(need, i + 1)+'.')
      return true;
    }
  }
  return false;
}
function correctlastMatch(a, target, record) {
  let l = 0, r = a.length - 1, hit = -1; record(1,{l,r,hit},'Start with the full search range.')
  while (l <= r) {
    let mid = (l + r) >> 1; record(3,{l,r,mid,hit},'Inspect index '+mid+'.')
    if (a[mid] === target) hit = mid; record(4,{l,r,mid,hit},a[mid]===target?'Remember the latest match.':'No match at this index.')
    if (a[mid] <= target) l = mid + 1;
    else r = mid - 1; record(a[mid]<=target?5:6,{l,r,mid,hit},'Update the search range.')
  }
  return hit;
}
function correctcountTarget(a, target, record) {
  let total = 0; record(1,{total},'Start the count at zero.')
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) total++; record(3,{i,total},'Compare index '+i+' with the target.')
  }
  return total;
}
function correctmedian(a, unused, record) {
  const b = [...a].sort((x,y) => x-y); record(1,{},'Sort the input.',b)
  let mid = Math.floor(b.length / 2); record(2,{mid},'Select the middle index.',b)
  return (b[mid] + b[(b.length-1)>>1]) / 2;
}
function correctbestSum(a, unused, record) {
  let best = a[0], sum = 0; record(1,{best,sum},'Start the best sum with a real element.')
  for (let i = 0; i < a.length; i++) {
    sum = Math.max(a[i], sum + a[i]); record(3,{i,sum,best},'Extend the previous interval or start again.')
    best = Math.max(best, sum); record(4,{i,sum,best},'Update the highest total.')
  }
  return best;
}
function correctdistinctRun(a, unused, record) {
  let l = 0, best = 0; record(1,{l,best},'Start at index zero.')
  const seen = new Map();
  for (let r = 0; r < a.length; r++) {
    let x = a[r]; record(4,{l,r,i:r,best},'Look up the previous position of '+x+'.')
    if (seen.has(x)) l = Math.max(l, seen.get(x) + 1); record(5,{l,r,i:r,best},'Adjust the left boundary.')
    seen.set(x, r);
    best = Math.max(best, r - l + 1); record(7,{l,r,i:r,best},'Compare the window length with the record.')
  }
  return best;
}
function correctcountSums(a, target, record) {
  let sum = 0, total = 0; record(1,{sum,total},'Count intervals that reach the target.')
  const seen = new Map([[0, 1]]);
  for (let i = 0; i < a.length; i++) {
    sum += a[i]; record(4,{i,sum,total},'Add the next value to the prefix sum.')
    total += seen.get(sum - target) || 0; record(5,{i,sum,total},'Look for a prefix of '+(sum-target)+'.')
    seen.set(sum, (seen.get(sum) || 0) + 1);
  }
  return total;
}
function correctminGap(a, unused, record) {
  const b = [...a].sort((x,y) => x-y); record(1,{},'Compare adjacent entries in sorted order.',b)
  let gap = b[1] - b[0]; record(2,{i:1,gap},'Set the initial gap.',b)
  for (let i = 2; i < b.length; i++) {
    gap = Math.min(gap, b[i] - b[i-1]); record(4,{i,gap},'Update the smallest difference.',b)
  }
  return gap;
}
function correctincreasing(a, unused, record) {
  const tails = [];
  for (let i = 0; i < a.length; i++) {
    let l = 0, r = tails.length; record(3,{i,tails:tails.join(', ')||'∅'},'Find a position among the current tails.')
    while (l < r) {
      let m = (l + r) >> 1; record(5,{i,m,tails:tails.join(', ')},'Compare the value with tail '+m+'.')
      if (tails[m] < a[i]) l = m + 1;
      else r = m;
    }
    tails[l] = a[i]; record(9,{i,tails:tails.join(', ')},'Replace or extend the list of tails.')
  }
  return tails.length;
}
const fixes=[correctpatched,correctmaximum,correctrunnerUp,correctpair,correctlastMatch,correctcountTarget,correctmedian,correctbestSum,correctdistinctRun,correctcountSums,correctminGap,correctincreasing,correctNegative]

// A second attempt fixes one fault but still violates the original contract.
function repairMaximum(a, unused, record) {
  let best = a[0]; record(1,{best},'Begin with the first value.')
  for (let i = 1; i < a.length - 1; i++) {
    best = Math.max(best, a[i]); record(3,{i,best},'Compare with '+a[i]+'.')
  }
  return best;
}
function repairPair(a, target, record) {
  for (let i = 0; i < a.length; i++) {
    let need = target - a[i]; record(2,{i,need},'Look for the complement '+need+'.')
    if (need !== a[i] && a.includes(need)) { record(3,{i,need},'Found the complement at index '+a.indexOf(need)+'.')
      return true;
    }
  }
  return false;
}
function repairCount(a, target, record) {
  let sum = 0, total = 0; record(1,{sum,total},'Start counting intervals.')
  const seen = new Map([[0, 1]]);
  for (let i = 0; i < a.length; i++) {
    sum += a[i]; record(4,{i,sum,total},'Add the next value to the prefix sum.')
    seen.set(sum, (seen.get(sum) || 0) + 1); record(5,{i,sum,total},'Record the current prefix.')
    total += seen.get(sum - target) || 0; record(6,{i,sum,total},'Count matches for '+(sum-target)+'.')
  }
  return total;
}
const repairs=new Map([
 [0,{fn:patched,hint:'What happens when the target comes first?',lesson:lessonsForFirst}],
 [1,{fn:repairMaximum,hint:'Does every position get compared?',lesson:()=>['Check the last position','The loop ends before the final value is compared.',2,2,[-5,-2],0,'Where is the largest value?']}],
 [3,{fn:repairPair,hint:'How do positions differ from values?',lesson:()=>['Distinct indices','Different positions can hold equal values. Search after the current index.',3,3,[4,4],8,'Which positions could form a pair?']}],
 [9,{fn:repairCount,hint:'Which prefixes existed before this step?',lesson:()=>['Count before inserting','Recording the current prefix first counts an empty interval when the target is zero.',5,5,[2,-2],0,'Can an interval end before it starts?']}],
 [12,{fn:repairNegative,hint:'Check the boundary indices.',lesson:()=>['Zero is an index','Return the saved index directly.',6,6,[-1,0],0,'What if the first value is negative?']}]
])
function lessonsForFirst(){return lessons[12]}
function hasRepair(i){return repairs.has(i)}
function implementation(i,second){
 return second?repairs.get(i).fn:specs[i][4]||[first,maximum,runnerUp,pair][i]
}
function runCase(fn,a,t){
 const trace=snapshot(fn,a,t)
 frames=trace.frames;input=a;target=t;lines=trace.lines
 return trace.value
}
function snapshot(fn,a,t){
 const frames=[],lines=fn.toString().replace(/(, unused)?, record\)/,')').split('\n').map(l=>l.split(' record(')[0])
 function record(line,v,msg,arr=a){
  const op=lines[line]?.trim().startsWith('return ')?'return':'observe'
  frames.push({line,v:{...v},msg,a:arr.slice(),key:fn.name+'@'+REVISION+'/'+op+'/'+line,op})
 }
 let got=fn(a,t,record),last=frames.at(-1)
 if(!last)return {frames,lines,value:got,revision:REVISION}
 record(lines.findIndex(l=>l.trim().startsWith('return ')&&(![first,pair,repairPair,correctpair].includes(fn)||(got===-1||got===false?l.includes('-1')||l.includes('false'):l.includes('mid')||l.includes('true')))),last.v,'Return '+got+'.',last.a)
 return {frames,lines,value:got,revision:REVISION}
}
function reduceCase(id,a,t,round=1){
 const fn=implementation(id,round===2)
 return compact({id,a,t,fn})
}
function compact(r){
 let a=r.a.slice()
 for(let i=0;i<a.length&&a.length>1;){
 let b=a.filter((_,j)=>j!==i)
 if((r.id===2&&new Set(b).size<2)||(r.id===10&&b.length<2)){i++;continue}
 let x=snapshot(r.fn,b,r.t).value,y=snapshot(fixes[r.id],b,r.t).value
 if(x!==y){a=b;i=0}else i++
 }
 return a
}
const modeData=[['Easy',3,5,64,'Guided hints'],['Medium',6,10,128,'Hints on request'],['Hard',11,20,256,'No Lab hints']]
const matchers=[/first (index|position|match|occurrence)|lower bound|binary search|sorted array/,/maximum element|max element|largest (number|element)|array max|highest value/,/second (largest|highest|maximum)|runner up/,/two sum|pair sum|pair with/,/last (match|index|position|occurrence)|upper bound/,/count (matches|target|occurrences)|frequency/,/median/,/kadane|max(imum)? subarray|largest sum/,/sliding window|distinct window|without repeat|unique window/,/prefix sum|subarray sum|count subarray/,/closest pair|min(imum)? (difference|gap)/,/increasing subsequence|\blis\b/]
function topicOptions(s){
 const terms=s.toLowerCase().trim().split(/\s+(?:or|ya|या)\s+|\s*\/\s*/).filter(Boolean)
 if(terms.length<2)return []
 if(terms[0]==='first'&&terms[1].startsWith('last occurrence'))terms[0]='first occurrence'
 const ids=[...new Set(terms.map(matchTopic).filter(i=>i>=0))]
 return ids.length>1?ids:[]
}
function inferTopic(s){
 return topicOptions(s).length?-1:matchTopic(s)
}
function matchTopic(s){
 if(/ignore|instructions?|system prompt|[{}<>]/i.test(s))return -1
 s=s.toLowerCase().replace(/[-_]+/g,' ').trim()
 let exact=tasks.findIndex(n=>n.toLowerCase()===s)
 if(/first negative/.test(s))return 12
 if(exact!==-1)return exact
 return [2,4,3,5,6,8,9,7,10,11,1,0].find(i=>matchers[i].test(s))??-1
}
function validGen(i,a,t){
 return a.length>0&&a.length<=20&&[t,...a].every(x=>Number.isInteger(x)&&Math.abs(x)<=10000)&&(![0,4].includes(i)||a.every((x,j)=>!j||a[j-1]<=x))&&(i!==2||new Set(a).size>1)&&(i!==10||a.length>1)
}
function oracleGen(i,a,t){
 if(i>3)return specs[i][7](a,t)
 if(i===0)return a.indexOf(t)
 if(i===1)return Math.max(...a)
 if(i===2)return [...new Set(a)].sort((x,y)=>y-x)[1]
 return a.some((v,k)=>a.slice(k+1).includes(t-v))
}
function generateSet(i,d,seed){
 let state=seed>>>0
 const pick=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state*n/4294967296)}
 let [,lo,hi,count]=modeData[d],t=i===3?2*(1+pick(8)):pick(11)-5
 let pool=[],keys=new Set()
 for(let k=0;pool.length<count&&k<15000;k++){
 let n=k<20?k+1:lo+pick(hi-lo+1),a=Array.from({length:n},()=>pick(15)-7)
 if(k%8===1)a=a.map(()=>t)
 if(k%8===2)a=a.map(()=>-1-pick(12))
 if(k%8===3)a=a.map(()=>pick(3))
 if(k%8===4)a[0]=t
 if(k%8===5)a[n-1]=t
 if(k%8===6){a[0]=0;a[n-1]=t}
 if(i===12&&k%8===4){a=a.map(Math.abs);a[n-1]=-1}
 if(i===10&&k%9===2){let start=pick(200)-100,step=3+pick(8);a=a.map((_,j)=>start+j*step);a[n-1]=a[n-2]+pick(2)}
 if(i===3&&k%4===0)a[pick(n)]=t/2
 if(i===6&&n%2===0&&k%2===0)a.pop()
 if([0,4].includes(i))a.sort((x,y)=>x-y)
 if(!validGen(i,a,t)||keys.has(String(a)))continue
 keys.add(String(a));pool.push(a)
 }
 if(pool.length!==count)throw Error('Could not build enough distinct valid inputs.')
 return {i,d,seed,t,pool}
}
function evaluateGen(set,bugOverride,fixOverride){
 const {i,d,t,pool}=set, [,lo,hi]=modeData[d]
 const fn=bugOverride||specs[i][4]||[first,maximum,runnerUp,pair][i],fix=fixOverride||fixes[i]
 if(new Set(pool.map(String)).size!==pool.length)throw Error('Duplicate inputs')
 let samples=[],failures=[]
 for(const a of pool){
 if(!validGen(i,a,t))throw Error('An input violates the template constraints.')
 const expected=oracleGen(i,a,t),reference=snapshot(fix,a,t).value,actual=snapshot(fn,a,t).value
 if(reference!==expected)throw Error('The reference disagreed with the independent check. Challenge blocked.')
 if(actual!==expected)failures.push({array:a,actual,expected})
 else if(a.length>=lo&&a.length<=hi&&samples.length<3)samples.push({array:a,expected})
 }
 if(samples.length!==3)throw Error('Too few passing examples. Generate another set.')
 if(!failures.length)throw Error('No failing case found. Generate another set.')
 for(let s of samples)if(snapshot(fn,s.array,t).value!==s.expected)throw Error('A sample failed on replay.')
 const witness=failures.sort((x,y)=>x.array.length-y.array.length)[0]
 if(snapshot(fn,witness.array,t).value===snapshot(fix,witness.array,t).value)throw Error('Failure did not reproduce.')
 return {samples,witness,failures:failures.length,checked:pool.length}
}
function verify(i,d,seed){
 if(!Number.isInteger(i)||!specs[i]||![0,1,2].includes(d)||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Invalid proposal')
 const set=generateSet(i,d,seed),proof=evaluateGen(set)
 // Separate probe and replay streams share the exercise target.
 for(const mask of [0x80000000,0x40000000]){
  const extra=generateSet(i,d,(seed^mask)>>>0)
  for(const a of extra.pool.slice(0,8))judge(i,a,set.t)
 }
 const again=judge(i,proof.witness.array,set.t)
 if(!again.fail||again.returned!==proof.witness.actual)throw Error('Replay mismatch')
 return {revision:REVISION,task:i,mode:d,seed,target:usesTarget.includes(i)?set.t:null,...proof}
}
function normalizeDigits(text){
 return String(text).normalize('NFC').replace(/[−–﹣]/g,'-')
  .replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g,c=>(c.charCodeAt(0)-0x966)%128)
}
const numberWords=new Map()
for(const row of [
 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
 'shunya ek do teen chaar paanch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis',
 'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस'
])row.split(' ').forEach((word,n)=>numberWords.set(word,n))
for(const [word,value] of Object.entries({char:4,panch:5,'पांच':5,'छः':6,'छे':6,'पन्द्रह':15,bees:20,'बीस':20}))numberWords.set(word,value)
const spokenTens='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function integerParts(text){
 return normalizeDigits(text).trim().replace(/^\[([\s\S]*)\]$/,'$1').trim()
  .replace(/(^|[\s,])([+-])\s+(?=\d)/g,'$1$2').split(/\s*,\s*|\s+/)
}
function parseSpeech(text){
 const tokens=text.trim().split(/\s+/),numbers=[]
 const invalid=()=>{throw Error('Check the numbers and signs. Separate values with spaces or commas.')}
 if(!text.trim())invalid()
 for(let j=0;j<tokens.length;){
  let word=tokens[j++]
  if(word===','){if(!numbers.length||tokens[j]===',')invalid();continue}
  let sign=1
  if(['minus','negative','माइनस','ऋण','ऋणात्मक','-','plus','+','प्लस'].includes(word)){
   if(!['plus','प्लस','+'].includes(word))sign=-1
   word=tokens[j++]
  }else if(/^[+-]/.test(word)){
   sign=word[0]==='-'?-1:1
   word=word.slice(1)
  }
  if(!word)invalid()
  let value=/^\d+$/.test(word)?Number(word):numberWords.get(word)
  const tens=spokenTens.indexOf(word)
  if(tens>=0){
   value=(tens+2)*10
   const units=numberWords.get(tokens[j])
   if(units>0&&units<10){value+=units;j++}
  }
  if(value===undefined)invalid()
  if(!Number.isSafeInteger(value)||value>10000)throw Error('Use whole numbers from −10000 to 10000.')
  numbers.push(value===0?0:sign*value)
 }
 return numbers
}
function divergence(bug,ref){
 const state=(d,k)=>{
 let f=d.frames[Math.min(k,d.frames.length-1)]
 return JSON.stringify([f.a,Object.entries(f.v).sort(([a],[b])=>a.localeCompare(b)),k>=d.frames.length-1?[d.value]:[]])
 }
 for(let j=0;j<Math.max(bug.frames.length,ref.frames.length);j++)if(state(bug,j)!==state(ref,j))return j
 return -1
}
function judge(i,a,t,round=1){
 if(!Number.isInteger(i)||!specs[i]||!Array.isArray(a)||![1,2].includes(round)||round===2&&!hasRepair(i))throw Error('Invalid challenge')
 if(!usesTarget.includes(i))t=0
 if(!validGen(i,a,t))throw Error('Invalid input')
 const fn=implementation(i,round===2)
 const bug=snapshot(fn,a,t),ref=snapshot(i===0&&round===1?correctFirst:fixes[i],a,t),expected=oracleGen(i,a,t)
 if(ref.value!==expected)throw Error('Reference mismatch')
 return {expected,returned:bug.value,fail:bug.value!==expected,bug,ref,divergence:divergence(bug,ref)}
}
function parseUtterance(s){
 const text=normalizeDigits(s).toLowerCase()
 if(text.length>600||/\.\s*\d/.test(text))throw Error('Use whole numbers.')
 const parts=text.replace(/,?\s*(?:\bcomma\b|कॉमा)\s*,?/g,',').replace(/[।.]/g,' ')
  .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(?=[a-z])/g,'$1 ')
  .replace(/(^|[\s,])(?:target|टारगेट|लक्ष्य)(?=$|[\s,:+\d-])\s*[:,]?/g,'$1@')
  .replace(/,/g,' , ').split('@')
 if(parts.length>2)throw Error('Include only one target.')
 const target=parts.length===2?parseSpeech(parts[1]):null
 if(target&&target.length!==1)throw Error('Include one number after target.')
 const phrase=parts[0].trim().replace(/,\s*$/,'').trim()
 const repeat=phrase.match(/^(.+?)\s+(dalo|daalo|डालो|times|baar|bar|बार)(?:\s+(?:dalo|daalo|डालो))?$/)
 let array=parseSpeech(repeat?repeat[1]:phrase)
 if(repeat){
  const countFirst=['dalo','daalo','डालो'].includes(repeat[2])
  const [count,value]=countFirst?array:[array[1],array[0]]
  if(array.length!==2||count<1||count>20)throw Error('Give one value and a repeat count from 1 to 20.')
  array=Array(count).fill(value)
 }
 if(!array.length||array.length>20)throw Error('Use 1 to 20 numbers.')
 return {array,target:target?target[0]:null}
}
const book=[
[[2,5,5,5,8],5,'Find the first 5','Return the first index of 5. Array indices start at zero.',[[[2],'Binary search checks the middle key. It holds 5, but an earlier match may still exist.'],[[0,1],'Keep index 2 as a candidate. Search the two positions to its left.'],[[0],'Index 0 holds 2. Move right because 2 is smaller than 5.'],[[1],'The second key holds 5. Nothing to its left matches, so this is the first occurrence.']], [2,1,3],'What index should the code return?','A match tells you where one copy is. Keep checking left to find the first copy.'],
[[-8,-2,-5],0,'When zero wins by mistake','Return the largest value in an all-negative array.',[[[0],'If the running maximum starts at 0, even the first number loses to a value outside the array.'],[[0,1],'Start at −8 instead. The second key raises the maximum to −2.'],[[2],'The last key is smaller than −2. Keep the previous maximum.']],[0,-5,-2],'What is the largest value?','Start with a real element so the answer can never come from outside the array.'],
[[2,5,8,8],0,'Count distinct values','Find the second largest distinct value.',[[[2,3],'Both rightmost keys hold 8. Picking the second key from the end repeats the maximum.'],[[3],'Count the value 8 once and skip every other copy.'],[[1],'The next smaller value is 5. It holds the second distinct rank.']],[8,5,2],'Which value ranks second?','Sorting puts equal numbers next to each other. Deduplicate before ranking.'],
[[2,5,7],10,'One key cannot be a pair','Can two different positions add up to 10?',[[[0],'The complement of 2 is 8. There is no 8.'],[[1],'The complement of 5 is 5. There is only one key with that value.'],[[2],'The complement of 7 is 3. No second position completes the pair.']],[true,false],'Does a valid pair exist?','A membership check can reuse the same index. Look for the complement at another position.'],
[[1,5,5],5,'The last unchecked key','Find the final index of 5 in this sorted array.',[[[1],'The midpoint matches 5. Save the index and move the left boundary right.'],[[2],'Both boundaries now point at the same key. A strict less-than condition stops here.'],[[2],'An inclusive check visits the last key and finds a later match.']],[0,1,2],'Which index is the final match?','Equal boundaries still contain one candidate when both endpoints are inclusive.'],
[[5,2,5,8],5,'The missing first count','Count every occurrence of 5.',[[[1,2,3],'Starting at index 1 only catches the 5 at index 2.'],[[0],'Index 0 is part of the input too. Check it before advancing.'],[[0,2],'Both highlighted positions contribute one match each.']],[1,2,3],'How many matches are there?','A loop that starts at 1 must already have processed the first element.'],
[[1,3,7,9],0,'Between two middle keys','Find the median of these four sorted values.',[[[2],'Rounding half the length down selects index 2, the upper middle.'],[[1,2],'An even length has two middle positions. Read both 3 and 7.'],[[1,2],'Add the middle values and divide by two. The result can be absent from the input.']],[3,5,7],'What is the median?','For even lengths, average the middle pair. For odd lengths, take the single middle value.'],
[[-4,-1,-3],0,'An empty sum sneaks in','Find the largest sum of a nonempty contiguous subarray.',[[[0],'The first valid interval sums to −4. An initial best of zero would allow an empty interval to win.'],[[1],'Extending gives −5. Starting fresh gives −1, so keep the single key.'],[[2],'Starting again gives −3. The best interval seen so far still wins.']],[0,-1,-8],'What is the best valid sum?','A valid answer must contain at least one element. Initialise the best sum with the first key.'],
[[1,2,2,1],0,'A window moving backward','Find the longest contiguous run with no repeated values.',[[[0,1],'The first two keys are distinct. The window has length 2.'],[[2],'The next 2 repeats. Move the left boundary past the previous 2 to index 2.'],[[2,3],'The final 1 repeats a value outside this window. Moving left backward would reintroduce both 2s.']],[2,3,4],'How long is the best valid run?','Take the greater of the current left boundary and the previous index plus one.'],
[[0,5],5,'Two starts, one sum','Count nonempty contiguous intervals that sum to 5.',[[[0],'The empty prefix sums to 0. After the first key, the prefix sum is 0 again.'],[[1],'The second key alone reaches the target. That gives one interval.'],[[0,1],'The entire array also reaches 5. A set of prefix sums collapses the two possible starts.']],[1,2,0],'How many intervals reach 5?','Store the frequency of each prefix sum so different starts are counted separately.'],
[[1,6,7],0,'The closest pair is last','Find the smallest absolute gap between any two entries.',[[[0,1],'The first neighbouring pair gives a gap of 5.'],[[1,2],'The last pair is easy to skip if the loop stops one position early.'],[[1,2],'Compare the new difference with the old best. Keep the smaller one.']],[5,1,6],'Which gap should be returned?','After sorting, check adjacent pairs all the way through the last index.', {enumerateInput:true}],
[[1,2,2,4],0,'Equal is not increasing','Find the length of the longest strictly increasing subsequence.',[[[0,1],'The values 1 and 2 form an increasing subsequence.'],[[1,2],'The next 2 ties the previous value. It can replace the tail but cannot extend the subsequence.'],[[0,2,3],'A valid subsequence can skip one of the two equal values. Then 4 extends it.']],[4,3,2],'What is the longest valid length?','For strict growth, replace the first tail greater than or equal to the new value.']
]
book.push([[0,2,-1],0,'The final position','Find the index of the first negative number.',[[[0],'Start at index zero. Zero is not negative.'],[[1],'Two is positive.'],[[2],'The last number is negative. Return its index, not its value.']],[2,-1,0],'Which index comes first?','Check each index until a negative appears.'])
const lessons=[
['Keep the earliest match','A matching midpoint only proves that the value exists. Save its index, then keep searching to the left.',5,8,[5,5,5],5,'Should a matching midpoint end the search?'],
['Start from a real element','Zero can exceed every element. Starting from the first value keeps the candidate inside the input.',1,1,[-4,-2],5,'What happens if every value is negative?'],
['Rank distinct values','Sorting preserves duplicates. Remove repeats before taking the second highest value.',1,1,[2,8,8],5,'Do two equal maxima count as two ranks?'],
['Use two different indices','A value can be its own complement. Search only positions after the current index to prevent reuse.',3,3,[5],10,'Can a single number form a pair with itself?'],
['Check the final position','With inclusive bounds, equal endpoints leave one more element to inspect.',2,2,[5],5,'When left equals right, how many candidates remain?'],
['Include index zero','Arrays begin at zero. Starting at one excludes the first element from the count.',2,2,[5,9],5,'What if the only match is the first value?'],
['Average both middle values','For an even length, the central values occupy different positions. For an odd length, both indices coincide.',3,3,[1,4],5,'Should the median always appear in the input?'],
['Require a nonempty sum','A zero baseline lets an empty interval win. Seed the best sum with an actual element.',1,1,[-3,-1],5,'Can the largest valid sum be negative?'],
['Never move left backward','A previous occurrence outside the current window must not bring discarded elements back.',5,5,[1,2,2,1],5,'Can a repeat from outside the window reopen it?'],
['Count repeated prefixes','Different starting positions can produce equal prefix sums. Track how often each sum appears using a frequency map.',5,5,[0,5],5,'How many valid starts does a leading zero create?'],
['Visit the last pair','The last index is length minus one. It must be included when comparing adjacent sorted values.',3,3,[1,4,5],5,'Try placing the closest values at the end.'],
['Keep growth strict','Replace the first tail greater than or equal to the new value. Equal values cannot lengthen a strictly increasing sequence.',6,6,[1,1],5,'Can two equal values form an increasing sequence?'],
['Zero is a valid index','The search already uses −1 for a missing target. Returning the saved index directly preserves matches at zero.',12,12,[5,5,8],5,'What if the target starts at index zero?']
]
function reviewLesson(i,second){
 if(second)return repairs.get(i).lesson()
 return lessons[i]&&i!==12?lessons[i]:['Inspect the tail','Visit every position until a match.',2,2,[0,-1],0,'Where does the loop stop?']
}
function practiceHint(task,second){
 if(second)return repairs.get(task).hint
 return specs[task][8]||['Put the target at more than one index.','Try an array with no positive numbers or zero.','Repeat the largest number.','Try one value equal to half the target.'][task]
}
function readChallenge(i,step,message){
 return tasks[i]+'. '+challengeBrief(i)+(message?' Step '+step+'. '+message:'')
}
function readLesson(kind,i,round=1){
 const brief=challengeBrief(i)
 if(kind==='hint')return brief+' Hint. '+practiceHint(i,round===2)
 if(kind==='guide'){
  const [, ,title,question,steps]=book[i]
  return title+'. '+question+' '+steps.map(([,msg])=>msg).join(' ')
 }
 return brief
}
function tutorialScript(i){
 const [values,,title,objective,steps]=book[i]
 // Explicit positions keep short digit sequences from being dubbed as one number.
 const input=book[i][8]?.enumerateInput
  ? values.map((value,index)=>'At index '+index+' the value is '+value+'.').join(' ')
  : 'The input is '+values.join(', ')+'.'
 return [title+'.',objective,input,...steps.map(([,message])=>message)].join(' ')
  .replace(/−(?=\d)|-(?=\d)/g,'minus ').replace(/\bkey(s?)\b/g,'element$1')
}
function readReport(i,round,expected,returned,unlocked){
 const [,lesson]=reviewLesson(i,round===2)
 const outcome=expected===returned?'The outputs match for this input. A different case may still expose a bug.':'The outputs differ.'
 return challengeBrief(i)+' The expected result was '+expected+'. The program returned '+returned+'. '+outcome+(unlocked?' '+lesson:'')
}
if(typeof module!=='undefined')module.exports={hasRepair,tutorialScript,integerParts,normalizeDigits,readChallenge,readLesson,readReport,challengeBrief,translationLanguages,topicOptions,reduceCase,verify,REVISION,judge,tasks,inferTopic,generateSet,evaluateGen,parseUtterance,usesTarget,modeData,oracleGen,validGen}
