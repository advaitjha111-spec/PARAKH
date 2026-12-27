const fs=require('node:fs'),assert=require('node:assert/strict'),tasks=require('../../web/engine').tasks
const cases=[
['int a[]={7,3,7,7}; int f=-1; for(int j=3;j>=0;j--) if(a[j]==7)f=j; cout<<f;',0,
'Starting from the right, in what order are values assigned to f inside the if?', '3,2,0',
'How would an immediate break after writing f affect stdout?',3,
'If only the element at index zero changed to 5, which match would survive?',2,
'Is skipping the check at j equal to zero safe for this array? Show the impact.', 'no would return 2',
'What protects the sentinel when none of the four entries equals seven?', 'if never writes f',
'int x=7; if(x==)cout<<1;', 'missing rhs of equality','f==0'],
['int a[]={5,12,12,6}; int p=0; for(int j=1;j<4;j++) if(a[j]>=a[p])p=j; cout<<p;',2,
'Which tie policy explains the index that I see?', 'last equal wins',
'If I remove the equality part of the comparison which position wins?',1,
'How many times does p change during the original scan?',2,
'What expression should be printed if I need the largest value itself and what would that show?', 'a[p] 12',
'If all entries became 5, where would p finish with >= ?',3,
'int a[]={1,4}; cout<<max(a[0] a[1]);','missing comma','p>1'],
['int a[]={9,2,5,9,5}; sort(a,a+5); int j=3; while(j>=0&&a[j]==a[4]) j--; cout<<(j<0?-1:a[j]);',5,
'What is j just as the scan comes to a halt?',2,
'Why is the output different from simply printing the penultimate element?', 'skips duplicate highest 9',
'Suppose all five entries become 9. Is a[-1] evaluated, and what prints?', 'no -1',
'Would replacing both fives by negative fives change the distinct runner-up to 2?', 'yes',
'Which value is at sorted index one for the original data?',5,
'int j=3; cout<<j-- --;', 'postdecrement result not modifiable','j==2'],
['int a[]={4,-2,4,10}; int total=0; for(int i=0;i<4;i++)for(int j=0;j<4;j++)if(i!=j && a[i]+a[j]==8)total++; cout<<total;',4,
'Show all ordered index pairs that get counted for eight.', '02,20,13,31',
'How many unordered pairs with different positions exist here?',2,
'If I drop only the different-index check, what total should I see?',6,
'With target twelve and the same loops, how many successes remain?',0,
'If I keep i!=j but begin j at i, what is printed?',2,
'int a[2]={1,2}; cout<<(a[0]+a[1]==3;', 'unclosed parenthesis','total==4'],
['int a[]={-3,-3,4,7}; auto u=upper_bound(a,a+4,-3); cout<<(u-a)-1;',1,
'Which value does u point to before I subtract the offset?',4,
'How does subtracting one convert this bound into a last-match position for minus three?', 'upper points past equals',
'For a missing query of zero would this expression alone falsely report a match? Which index?', 'yes 1',
'If the query is below every entry, what is the printed difference after subtraction?',-1,
'For a query of seven, is it legal to subtract a from the end pointer here?', 'yes same array one past',
'int a[]={1}; auto u=upper_bound(a,a+1);', 'missing third argument','u==a+2'],
['int a[]={-2,-1,-1,4,4}; auto l=lower_bound(a,a+5,-1); auto r=upper_bound(a,a+5,-1); cout<<(r-l);',2,
'Give the two offsets from a used to calculate the frequency.', '1 and 3',
'If both lookups asked for 3 instead, would their distance be negative, zero or positive?', 'zero',
'Which element does the exclusive end of the minus-one range refer to?',4,
'Can I safely rely on these bounds for an arbitrary unsorted array? Explain the ordering requirement.', 'no partitioned wrt target',
'What result would accidentally adding one to the pointer difference give on this input?',3,
'int n=0; for(int i=0;i<3;++i){n++} cout<<n;', 'missing semicolon after n++','r-l==2'],
['int a[]={8,5,7,1}; sort(a,a+4); cout<<a[1]+a[2]/2.0;',8.5,
'Explain the precedence behind the extra two and a half in this output.', '5+7/2',
'What expression using parentheses produces the ordinary median and what is it?', '6 (5+7)/2.0',
'If I change just 2.0 to the integer literal 2, what will the unparenthesized line print?',8,
'What are the two values excluded by a correct middle-pair calculation?', '1 and 8',
'If the original 8 becomes 6, what does the existing expression produce after sorting?',8,
'int a[2]={1.5,4}; cout<<a[0];', 'narrowing brace double to int','a[2]==7'],
['int a[]={-8,6,-1,4,-12,2}; int s=0,b=-99; for(int x:a){s+=x;b=max(b,s);if(s<0)s=0;} cout<<b;',9,
'Which three consecutive values contribute to the peak?', '6 -1 4',
'How many resets of s happen in total?',2,
'Why is the isolated minus one retained instead of clearing the running sum?', 'partial sum 5 positive',
'What output would this exact update order give on a replacement array of six minus twos?',-2,
'If the second-to-last entry were zero, what new maximum would print?',11,
'int s=2; int b=4; cout<<max<int>(s b);','missing comma','b>s'],
['string t="abbcde"; int l=0,b=0; int last[128]={}; for(int r=0;r<6;r++){l=max(l,last[t[r]]);b=max(b,r-l+1);last[t[r]]=r+1;} cout<<b;',4,
'At the second b, what new value does the left boundary take?',2,
'Name the longest substring that survives after the repeated character.', 'bcde',
'What is stored in the table for b when the program finishes?',3,
'Why store r plus one when the table begins filled with zeros?', 'next allowed start and zero unseen',
'What would happen to l at c if I assigned last[t[r]] directly instead of taking max?', 'moves backwards to 0',
'string t="ab"; cout<<t[0].size();', 'char has no size','l==2'],
['int a[]={3,0,-3,3}; int n=0; for(int r=0;r<4;r++){int s=0;for(int l=r;l>=0;l--){s+=a[l];if(s==3)n++;}} cout<<n;',4,
'How many matches end at the final index? List their starting positions.', '2 starts 3 and 0',
'Why does the zero allow a second matching interval starting at index zero?', '3 and 3,0',
'With target zero, how many nonempty intervals qualify instead?',4,
'Which single-element intervals meet the original target?', 'indices 0 and 3',
'What does the running sum equal after the entire inner scan for r equal to two?',0,
'int s=0; int n=1; cout<<(s==0?n);','missing colon false branch','n>2'],
['int a[]={-8,-3,6,9,20}; int d=abs(a[0]-a[1]); for(int i=2;i<5;i++) d=min(d,abs(a[i]-a[i-1])); cout<<d;',3,
'At which iteration is the initial gap first improved?', 'i=3',
'Which pair sets the initial distance and what is that distance?', '-8 -3 gap 5',
'If I delete the last entry and adjust the loop bound, does the minimum change?', 'no 3',
'What gap would result after replacing just 9 by 15 in the sorted array?',5,
'Why is considering neighbours sufficient after sorting for minimum distance?', 'nonadjacent spans nonnegative gaps',
'int a[]={3,5}; cout<<abs(a[0],a[1]);', 'abs takes one argument','d<5'],
['int a[]={5,1,4,2,3}; int tails[5],k=0; for(int v:a){int i=lower_bound(tails,tails+k,v)-tails; tails[i]=v; if(i==k)k++;} cout<<k;',3,
'What is the active portion of tails just after processing the 2?', '1,2',
'Why does 1 replace 5 rather than extend the length?', 'lower bound position 0',
'If the last element is also 2, what length remains under lower_bound?',2,
'Give a strictly increasing subsequence of the original input that witnesses the final k.', '1,2,3',
'How many elements are in the range passed to lower_bound on its very first call?',0,
'int tails[4]; int *it=2;', 'invalid int to pointer','k==3'],
['int a[]={4,-1,-6,2}; int p=3; while(p>=0&&a[p]>=0)--p; cout<<p;',2,
'Why am I finding the rightmost negative rather than the leftmost?', 'scan backwards stops at -6',
'Which index actually holds the first negative from the left?',1,
'If every entry were positive, what final p would be printed and why is the guard safe?', '-1 short circuit',
'How many decrements run on the current input?',1,
'If the last entry changes to minus eight, how many times will the body run?',0,
'int p=0; continue; cout<<p;', 'continue outside loop','p==2']]
const plan=[]
for(const [i,row] of cases.entries()){
 const [body,out,...rest]=row
 const [bad,reason,condition]=rest.slice(-3),exit=76+i
 const add=(kind,code,question,key,goal='')=>plan.push({id:plan.length+1,task:tasks[i],kind,source:'#include <iostream>\n#include <algorithm>\n#include <string>\nusing namespace std;\nint main(){\n'+code+'\n}',question,key:String(key),goal})
 for(let j=0;j<10;j+=2)add('analysis',body,rest[j],rest[j+1],String(out))
 if(i<9)add('mismatch',body,'The test panel says output differs. I typed '+(out+19)+' as expected output for '+tasks[i]+'. Which value should I have seen and what detail accounts for it?',out+' and explain',String(out-11))
 add('compile',bad,'My '+tasks[i]+' code triggered a diagnostic. Which C++ rule did I break and how can I correct just that line?',reason)
 add('runtime',body.replace(/cout<<[^;]+;$/,'')+' if('+condition+') return '+exit+'; cout<<234;','In this '+tasks[i]+' run, the expected marker 234 never appeared. Can you trace the early return and identify the exit code?',condition+' return '+exit)
}
assert.equal(new Set(plan.map(q=>q.question)).size,100)
const files=fs.readdirSync('evidence',{recursive:true}).filter(s=>/\.(jsonl?|md|csv)$/.test(s)&&!s.includes('cpp462'))
for(const file of files){
 const text=fs.readFileSync('evidence/'+file,'utf8').toLowerCase()
 for(const q of plan)assert(!text.includes(q.question.toLowerCase()),file+' repeated '+q.id)
}
console.log('Checked',files.length,'prior evidence files')
const target=__dirname+'/plan.json'
if(fs.existsSync(target))assert.deepEqual(JSON.parse(fs.readFileSync(target)),plan)
else fs.writeFileSync(target,JSON.stringify(plan,null,1))
