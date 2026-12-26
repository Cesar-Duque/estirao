const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
const src=html.match(/\/\* viagem:inicio \*\/([\s\S]*?)\/\* viagem:fim \*\//)[1]
const {bau,DESCANSO,viagem,rodado,mensagem,PARADAS,METROS}=new Function(src+';return{bau,DESCANSO,viagem,rodado,mensagem,PARADAS,METROS}')()

// o caminhão nunca anda para trás nem dá salto quando a rolagem avança
let a=viagem(0)
for(let q=0;q<=1;q+=.001){
 const v=viagem(q)
 assert(v.km>=a.km&&v.hora>=a.hora&&v.metros>=a.metros&&v.cena>=a.cena&&v.zoom<=a.zoom,'recuou em '+q)
 assert(v.metros-a.metros<METROS*.003,'salto em '+q)
 assert(v.farol>=0&&v.farol<=1.0001&&v.cena<=3)
 assert(v.frases.filter(o=>o>0).length<=1,'duas frases juntas em '+q)
 a=v
}
const ini=viagem(0),fim=viagem(1)
assert.deepEqual([ini.cena,ini.km,ini.hora,ini.metros,ini.trecho,ini.farol],[0,0,'04:30',0,'São Paulo',1])
assert.deepEqual([fim.cena,fim.km,fim.hora,fim.trecho],[3,700,'19:00','Florianópolis'])
assert(Math.abs(fim.metros-METROS)<1e-9&&fim.zoom===1&&Math.abs(fim.farol-1)<1e-9)
assert.deepEqual(viagem(-1),ini);assert.deepEqual(viagem(2),fim)
assert.equal(rodado(.12),0);assert.equal(rodado(.92),rodado(1))
// com movimento reduzido, cada parada mostra uma cena inteira
PARADAS.forEach((q,i)=>assert.equal(viagem(q).cena,i))
PARADAS.slice(1).forEach((q,i)=>assert.equal(viagem(q).frases[i+1],1))
PARADAS.forEach((q,i)=>assert.equal(viagem(q).estica[i],1,'frase parada ainda estreita'))
assert(fs.statSync(path.join(__dirname,'compartilhar.jpg')).size<3e5)

assert.equal(mensagem({origem:' Santos ',destino:'Itajaí',tipo:'Carga fechada'}),'Olá! Quero uma cotação de transporte.\nOrigem: Santos\nDestino: Itajaí\nServiço: Carga fechada')
assert.match(mensagem({origem:'a',destino:'b',tipo:'c',carga:' café ',data:'2027-01-09'}),/\nCarga: café\nColeta: 09\/01\/2027$/)

// nunca há carga de dois serviços no baú, nem carga com a lateral fechada
for(let q=0;q<=1;q+=.001){const b=bau(q),com=b.servicos.filter(s=>s.dentro.some(Boolean));assert(com.length<=1&&(!com.length||b.aberto===1),'baú em '+q)}
DESCANSO.forEach((q,i)=>{const b=bau(q);assert.equal(b.vez,i);assert(b.servicos[i].dentro.every(d=>d===1),'serviço '+i+' incompleto')})
assert(!/fict[ií]ci|por IA/i.test(html))
for(const [,f] of html.matchAll(/url\((fontes\/[^)]+)\)/g))assert(fs.existsSync(path.join(__dirname,f)),f)

// os links do topo param nas cenas certas
PARADAS.slice(1).forEach((q,i)=>assert.equal(+html.match(new RegExp(`id="${['estrada','serra','chegada'][i]}" style="--q:([\\d.]+)`))[1],q))

const fotos=['caminhao','roda','cerca','traseira','lado','bau',...new Set([...html.matchAll(/\['(\w+)',\d+\.\d/g)].map(m=>m[1])),...[...html.matchAll(/foto:'(\w+)'/g)].map(m=>m[1])]
assert.equal(fotos.length,16)
const peso=[...fotos.map(f=>`img/${f}.webp`),'fontes/archivo.woff2','index.html'].reduce((s,f)=>s+fs.statSync(path.join(__dirname,f)).size,0)
assert(peso<1.5e6,'página com '+peso+' bytes')
for(const [,id] of html.matchAll(/href="#(\w+)"/g))assert(html.includes(`id="${id}"`),'link sem destino: '+id)
console.log(`Estirão OK · ${Math.round(peso/1024)} KB`)
