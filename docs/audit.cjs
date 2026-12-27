const ts = require("../mobile/node_modules/typescript")
const fs = require("node:fs")
const root = "mobile/"
const files = ["app","components","constants","src"].flatMap(d=>fs.readdirSync(root+d,{recursive:true}).filter(f=>/\.tsx?$/.test(f)).map(f=>d+"/"+f.replaceAll("\\","/"))).sort()
let out="", count=0
for(const file of files){
 const source=ts.createSourceFile(file,fs.readFileSync(root+file,"utf8"),ts.ScriptTarget.Latest,true)
 const tags=new Set(), events=[]
 function visit(n){
  if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n))tags.add(n.tagName.getText())
  if(ts.isJsxAttribute(n)&&/^(on[A-Z]|href$|action$)/.test(n.name.getText())||ts.isCallExpression(n)&&/^Gesture\./.test(n.expression.getText())&&ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.getText()==="Gesture"){
   events.push("- L"+(source.getLineAndCharacterOfPosition(n.getStart()).line+1)+" `"+n.getText().replace(/\s+/g," ").replaceAll("`","'")+"`")
   count++
  }
  ts.forEachChild(n,visit)
 }
 visit(source)
 out+="\n## "+file+"\n\n"+[...tags].join(", ")+"\n\n"+events.join("\n")+"\n"
}
fs.writeFileSync("docs/frontend-controls.md","# Source cross-reference\n\n"+files.length+" source files, "+count+" callback, link and gesture sites including forwarded props and layout events. These are source occurrences, not distinct user actions. See the integration matrix for behavior. Run node docs/audit.cjs from the repository root.\n"+out)
