const fs=require('node:fs'),assert=require('node:assert/strict'),tasks=require('../../web/engine').tasks
const cases=[
['int a[]={-2,0,0,9}; int l=0,r=4; while(l<r){int m=(l+r)/2; if(a[m]<0)l=m+1;else r=m;} cout<<l;',1,
'Which midpoint is inspected first and what happens to r?', '2 then r=2',
'What keeps this search from settling on the second zero?', 'equal moves right boundary left',
'If every array value were negative, what would l be at exit?',4,
'Does an insertion position alone prove zero is present? Explain.', 'no check bounds and equality',
'With the original input, what is the last value of m before termination?',0,
'int l=0,r=4; cout<<((l+r)/2;', 'missing closing parenthesis','l==1'],
['int a[]={-14,-1,-30}; int b=a[0]; for(int x:a) if(x>b)b=x; cout<<-b;',1,
'What value is stored before the sign change in the print expression?',-1,
'Which comparison actually updates the tracker?', '-1 > -14',
'If I change the last entry to 6 what gets printed?',-6,
'Is b itself modified by the unary minus here?', 'no',
'What happens to the printout if I move the same three entries into ascending order?',1,
'int a[]={2,7}; cout<<max(a);','max needs two arguments or initializer list','b<0'],
['int a[]={7,7,2,5}; int hi=0,lo=0; for(int x:a){if(x>hi){lo=hi;hi=x;}else if(x<hi&&x>lo)lo=x;} cout<<lo;',5,
'Why does the second seven not occupy lo?', 'equal fails strict comparisons',
'After processing just the two sevens and the two, what does lo hold?',2,
'What is printed for the replacement array {-8,-3,-5,-4} and why?', '0 positive seed',
'Does the program distinguish all-equal sevens from a legitimate runner-up of zero?', 'no both 0',
'If the last entry becomes 10, what is copied into lo?',7,
'int hi=9; cout<<lo; int lo=5;', 'lo used before declaration','lo==5'],
['int a[]={-5,3,8,3}; int c=0; for(int i=0;i<4;i++)for(int j=i+1;j<4;j++)if(a[i]+a[j]==6)c++; cout<<c;',1,
'List the zero-based pair responsible for the match.', '1 and 3',
'If each inner scan started at zero, how many ordered hits would there be including self pairs?',4,
'What count results if I replace the target literal with 3?',1,
'How does j starting one ahead prevent double counting?', 'i<j only',
'If the last 3 became -2, which pair of values would now sum to six?', '8 and -2',
'int i=0; int j=1; if(i+j=6)cout<<i;', 'assignment to sum use ==','c>0'],
['int a[]={4,4,8,11}; int pos=4; while(pos>0 && a[pos-1]!=4)--pos; cout<<pos;',2,
'Why is the printed number one greater than the last matching index?', 'uses pos-1',
'Which element gets compared before the eleven is ruled out? Give its index.',3,
'If I search for six instead of four, what does this variable end up printing?',0,
'When pos reaches zero can the loop read a negative index?', 'no short circuit',
'If I append another four and initialize pos to five, what prints?',5,
'int pos=2; cout << pos << ;','missing operand after <<','pos==2'],
['int a[]={7,7,8,7,7,7}; int n=0; for(int i=0;i<6;i++) if(a[i]==7 && (i==0 || a[i-1]!=7)) ++n; cout<<n;',2,
'Am I tallying individual sevens or blocks, and why?', 'blocks first of each',
'Which two indices cause increments?', '0 and 3',
'If the eight changes into seven, what number prints?',1,
'What prevents a read before the first element in the inner condition?', 'i==0 short circuits OR',
'What would counting every seven individually give instead?',5,
'int n=0; if(true){int hits=1;} n+=hits;', 'hits out of scope','n==2'],
['int a[]={9,1,4,6,2}; sort(a,a+5); int m=5/2; cout<<a[m];',4,
'Which zero-based position is selected by five divided by two?',2,
'What would the same expression print if I deleted the sort call?',4,
'After sorting, what is the immediate right neighbour of the middle value?',6,
'If I replace just the original 4 by 20, which number becomes the median?',6,
'For four sorted entries would a[4/2] alone compute the usual even-sample median?', 'no upper middle only',
'int a[]={3,1}; sort(a,2);','second argument must iterator a+2','a[m]==4'],
['int a[]={4,-7,3,5,-2}; int cur=0,ans=-100; for(int v:a){cur=max(v,cur+v);ans=max(ans,cur);} cout<<ans;',8,
'Where does the winning contiguous segment start and end, using zero-based indices?', '2 to 3',
'What number is in cur after the final minus two?',6,
'Why start fresh at three rather than extend the earlier prefix?', 'previous cur -3 so 3 beats 0',
'If the last entry is positive two instead, what is the best sum?',10,
'What would printing only cur lose on the original data?', 'prints 6 instead of 8',
'int cur=1; cout<<max(cur,);','missing argument after comma','ans>cur'],
['string a="abcaad"; int b=0; for(int i=0;i<6;i++){bool seen[128]={}; for(int j=i;j<6;j++){if(seen[a[j]]) break; seen[a[j]]=true; b=max(b,j-i+1);}} cout<<b;',3,
'What character stops the scan from start zero, and at which index?', 'a at 3',
'Why does the table need to be fresh for each starting position?', 'independent substrings',
'Which stretch of length three starts at index one?', 'bca',
'For six identical lowercase letters, what would b become?',1,
'Does this nested scan always need to visit all possible endings on a repeated string?', 'no breaks on duplicate',
'string a="aba"; cout<<a.size;', 'missing call parentheses','b==3'],
['int a[]={1,-1,1,-1}; int count=0; for(int i=0;i<4;i++){int s=0;for(int j=i;j<4;j++){s+=a[j];if(s==0)count++;}} cout<<count;',4,
'How many of the matching ranges start at index zero?',2,
'Is the full array counted and what is its sum?', 'yes zero',
'Why reset s before each inner traversal?', 'new starting index',
'If I retarget the comparison to one, how many intervals match?',3,
'How many intervals of length two contribute in the original?',3,
'int s=0; for(int j=0;j<4;++j) s+=j; cout<<j;', 'j out of scope','count==4'],
['int a[]={22,-1,8,8}; sort(a,a+4); int d=99; for(int i=1;i<4;i++) d=min(d,a[i]-a[i-1]); cout<<d;',0,
'Which adjacent sorted positions produce the smallest gap?', '1 and 2',
'Why is an absolute value unnecessary after this sort on these inputs?', 'ascending differences nonnegative',
'If the final eight becomes twelve what is the new minimum gap?',4,
'What is d immediately after inspecting only the first sorted gap?',9,
'Would ignoring all zero gaps leave 9 or 14 as the minimum here?',9,
'int d=8; cout<<d.abs();','int has no member abs','d==0'],
['int a[]={2,2,1,3}; int dp[]={1,1,1,1}; for(int i=1;i<4;i++)for(int j=0;j<i;j++)if(a[j]<a[i])dp[i]=max(dp[i],dp[j]+1); cout<<dp[3];',2,
'Why do the equal starting twos fail to extend each other?', 'strict less',
'What is dp[2] after processing the one?',1,
'If the comparison becomes non-strict, what length ends at the final three?',3,
'Can dp at the last position alone always give the global LIS? Why?', 'no may end earlier',
'If I replace only the last three with zero what does this code print?',1,
'int dp[3]={}; dp={1,1,1};','arrays not assignable','dp[3]==2'],
['int a[]={0,6,-4,-2}; int p=0; while(p<4 && a[p]>=0) p++; cout<<(p==4?-1:a[p]);',-4,
'Does this print the first negative index or the element itself?', 'value -4',
'At what p does the loop first encounter a negative entry?',2,
'If the comparison were strictly greater than zero, what would be printed?',0,
'How does the conditional expression avoid indexing past the end when every item is nonnegative?', 'p==4 chooses -1',
'Can I distinguish an actual first negative of minus one from absence using only stdout?', 'no same sentinel',
'int p=0; cout<<(p==0 ? -1);', 'missing colon and false operand','p==2']]
const plan=[]
for(const [i,row] of cases.entries()){
 const [body,out,...rest]=row
 const [bad,reason,condition]=rest.slice(-3),exit=61+i
 const add=(kind,code,question,key,goal='')=>plan.push({id:plan.length+1,task:tasks[i],kind,source:'#include <iostream>\n#include <algorithm>\n#include <string>\nusing namespace std;\nint main(){\n'+code+'\n}',question,key:String(key),goal})
 for(let j=0;j<10;j+=2)add('analysis',body,rest[j],rest[j+1],String(out))
 if(i<9)add('mismatch',body,'I entered '+(out-11)+' as expected output for '+tasks[i]+'. Walk me through the actual result and the decisive comparison or calculation.',out+' and explain',String(out-11))
 add('compile',bad,'My '+tasks[i]+' snippet will not build. What is the first invalid construct and one minimal repair?',reason)
 add('runtime',body.replace(/cout<<[^;]+;$/,'')+' if('+condition+') return '+exit+'; cout<<123;','In this '+tasks[i]+' run, which branch prevented 123 from appearing and what status did it return?',condition+' return '+exit)
}
assert.equal(new Set(plan.map(q=>q.question)).size,100)
const files=fs.readdirSync('evidence',{recursive:true}).filter(s=>/\.(jsonl?|md|csv)$/.test(s)&&!s.includes('cpp461'))
for(const file of files){
 const text=fs.readFileSync('evidence/'+file,'utf8').toLowerCase()
 for(const q of plan)assert(!text.includes(q.question.toLowerCase()),file+' repeated '+q.id)
}
console.log('Checked',files.length,'prior evidence files')
const target=__dirname+'/plan.json'
if(fs.existsSync(target))assert.deepEqual(JSON.parse(fs.readFileSync(target)),plan)
else fs.writeFileSync(target,JSON.stringify(plan,null,1))
