const {chromium}=require('playwright-core')
const {tasks,generateSet,judge}=require('../web/engine')
const assert=require('node:assert/strict')
const methods=[
 'for(int i=0;i<n;i++)if(a[i]==t)return i;return -1;',
 'return *max_element(a,a+n);',
 'sort(a,a+n);for(int i=n-2;i>=0;i--)if(a[i]!=a[n-1])return a[i];return -1;',
 'for(int i=0;i<n;i++)for(int j=0;j<i;j++)if(a[i]+a[j]==t)return 1;return 0;',
 'for(int i=n-1;i>=0;i--)if(a[i]==t)return i;return -1;',
 'return count(a,a+n,t);',
 'sort(a,a+n);return (a[n/2]+a[(n-1)/2])/2.0;',
 'int b=a[0],s=0;for(int i=0;i<n;i++){s=max(a[i],s+a[i]);b=max(b,s);}return b;',
 'int b=0,l=0;for(int i=0;i<n;i++){for(int j=l;j<i;j++)if(a[i]==a[j])l=j+1;b=max(b,i-l+1);}return b;',
 'int c=0;for(int i=0;i<n;i++){int s=0;for(int j=i;j<n;j++){s+=a[j];c+=s==t;}}return c;',
 'sort(a,a+n);int g=a[1]-a[0];for(int i=2;i<n;i++)g=min(g,a[i]-a[i-1]);return g;',
 'int d[20],m=0;for(int i=0;i<n;i++){int j=lower_bound(d,d+m,a[i])-d;d[j]=a[i];m=max(m,j+1);}return m;',
 'for(int i=0;i<n;i++)if(a[i]<0)return i;return -1;'
]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  await p.goto((process.env.CHECK_SITE||'http://127.0.0.1:4173')+'/playground/',{timeout:90000})
  for(const [i,method] of methods.entries()){
   const {pool,t}=generateSet(i,1,35+i)
   const unique=[...new Map(pool.map(a=>[a.join(),a])).values()]
   const cases=[true,false].flatMap(fail=>unique.filter(a=>{const {expected,returned}=judge(i,a,t);return (expected!==returned)===fail}).slice(0,5))
   for(const a of unique)if(cases.length<10&&!cases.includes(a))cases.push(a)
   assert.equal(cases.length,10)
   const expected=cases.map(a=>Number(judge(i,a,t).expected)).join('\n')
   await p.fill('#code','#include <algorithm>\n#include <iostream>\nusing namespace std;\ndouble solve(int a[],int n,int t){'+method+'}\nint main(){int n,t,a[20];while(cin>>n>>t){for(int i=0;i<n;i++)cin>>a[i];cout<<solve(a,n,t)<<"\\n";}}')
   await p.fill('#values',cases.map(a=>[a.length,t,...a].join(' ')).join('\n'))
   await p.fill('#goal',expected)
   await p.click('#run')
   await p.waitForSelector('#run:enabled',{timeout:140000})
   assert.equal((await p.innerText('#result')).trimEnd(),expected,tasks[i])
   assert.equal(await p.innerText('#state'),'Matches your expectation')
   console.log(tasks[i],cases.length)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
