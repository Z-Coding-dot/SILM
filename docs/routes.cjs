// Run after the Laravel suite with KARAKTAR_ROUTE_AUDIT=1
const fs=require('node:fs')
const base=__dirname+'/../backend/storage/framework/testing/'
const read=name=>fs.readFileSync(base+name,'utf8').trim()
const requests=read('routes.ndjson').split(/\r?\n/).map(line=>JSON.parse(line))
const operations=JSON.parse(read('api-list.json')).flatMap(route=>route.method.split('|').filter(m=>m!=='HEAD'&&!(m==='GET'&&route.uri.endsWith('/broadcasting/auth'))).map(m=>m+' '+route.uri.replace(':public_id','')))
let out='| Operation | Successful request in test | Other HTTP statuses |\n|---|---|---|\n'
const gaps=[]
for(const op of operations){
const calls=requests.filter(([key])=>key===op)
const successes=[...new Set(calls.filter(([,code])=>code>=200&&code<400).map(([, ,test])=>test))].sort()
if(!successes.length)gaps.push(op)
out+='| `'+op+'` | '+(successes.map(name=>'`'+name+'`').join(', ')||'Missing')+' | '+[...new Set(calls.filter(([,code])=>code>=400).map(([,code])=>code))].sort().join(', ')+' |\n'
}
const intro='# Route coverage\n\n'+(operations.length-gaps.length)+' of '+operations.length+' API operations returned 2xx or 3xx in the Laravel test run. Counts use a method and route template, excluding HEAD and the unused GET alias for broadcast authorization. The provider parameter is shared by Google and Apple. Each test name points to backend/tests/Feature. A successful response does not establish full branch coverage, mobile interaction or live delivery.\n\n'
fs.writeFileSync(__dirname+'/backend-route-coverage.md',intro+out)
console.log(intro,gaps)