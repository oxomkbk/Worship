import {build} from 'esbuild'
import fs from 'node:fs'
const read=n=>fs.readFileSync(n,'utf8')
const bundle=await build({entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',target:'es2021',minify:true,legalComments:'inline'})
const assets={}
for(const file of fs.readdirSync('assets',{recursive:true})){
 const name=file.replaceAll('\\','/'),ext=name.split('.').pop()
 const mime={svg:'image/svg+xml',webp:'image/webp',glb:'model/gltf-binary',woff2:'font/woff2'}[ext]
 if(!mime||name==='serif.woff2'||name.startsWith('tex/sand'))continue
 assets[name]=ext==='svg'?read('assets/'+name).trim():'data:'+mime+';base64,'+fs.readFileSync('assets/'+name).toString('base64')
}
let html=read('src/shell.html').replace('/*STYLE*/',()=>read('src/style.css').replace('TITLEFONT',assets['title.woff2']))
delete assets['title.woff2']
const licenses=['three-LICENSE','meshopt-license.md','lobe-icons-LICENSE'].map(f=>read('vendor/'+f)).concat(read('assets/brush-OFL.txt'))
html=html.replace('/*CODE*/',()=>('const FILES='+JSON.stringify(assets)+';\n'+bundle.outputFiles[0].text).replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('index.html',html+'\n<!--\n'+licenses.join('\n')+'\n-->')
console.log('index.html', (Buffer.byteLength(html)/1048576).toFixed(2),'MiB')
