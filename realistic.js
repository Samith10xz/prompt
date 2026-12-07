/* Graphix Prompt Studio — Realistic Studio (v1.6). Built from the Graphix UGC realism standard. */
{
/* Realistic Studio AI (v1.6): backend first (/api/write), then the visitor's own
   Gemini or OpenAI key from Connect AI. Keys stay in this browser or on the server. */
const RSAI=(()=>{
 const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
 const be=()=>(window.GPS_BACKEND_URL||'')||get('gps_backend_url')||'';
 const key=()=>{const k=get('gps_ai_key');return k&&k.key&&k.provider!=='claude'?k:null};
 const toB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
 async function run(prompt,images){
  const imgs=await Promise.all((images||[]).map(toB64));
  const b=be();
  if(b){try{const r=await fetch(b.replace(/\/$/,'')+'/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,images:imgs})});
   const d=await r.json().catch(()=>({}));if(r.ok&&d.text)return {text:d.text};if(r.status===429)throw {code:'rate_limited'};}catch(e){if(e&&e.code)throw e}}
  const k=key();
  if(k&&k.provider==='gemini'){
   const parts=[...imgs.map(u=>({inline_data:{mime_type:u.slice(5,u.indexOf(';')),data:u.split(',')[1]}})),{text:prompt}];
   const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key='+encodeURIComponent(k.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:{temperature:.8}})});
   if(r.status===429)throw {code:'rate_limited'};if(!r.ok)throw {message:'Gemini returned '+r.status+'. Check the key in Connect AI.'};
   const d=await r.json();return {text:((d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts)||[]).map(p=>p.text||'').join('')};}
  if(k&&k.provider==='openai'){
   const content=[{type:'text',text:prompt},...imgs.map(u=>({type:'image_url',image_url:{url:u}}))];
   const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+k.key},body:JSON.stringify({model:'gpt-4o-mini',messages:[{role:'user',content}]})});
   if(r.status===429)throw {code:'rate_limited'};if(!r.ok)throw {message:'OpenAI returned '+r.status+'. Check the key in Connect AI.'};
   const d=await r.json();return {text:(d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content)||''};}
  throw {code:'not_granted',message:'Connect AI on the Builder page first (a Gemini or OpenAI key, or a backend).'};
 }
 function sampler(){const s=(i,o)=>run(i,o&&o.images);
  s.json=async(i,o)=>{const {text}=await run(i+'\n\nReturn valid JSON only.',o&&o.images);const m=(text||'').match(/\{[\s\S]*\}/);if(!m)return text;try{return JSON.parse(m[0])}catch(e){return text}};
  s.limits=async()=>({images:true});return s}
 return {available:()=>!!be()||!!key(),sampler};
})();
const REAL='Shot as a recent iPhone camera-roll photo, not portrait mode, not zoomed. Face in crisp focus with natural phone sharpening, moderate depth of field. Light only from real sources, no studio fill, so the face is shaded unevenly and the cheeks and neck have different tones. Unretouched skin with natural colour variation, a slight sheen on the forehead or nose, softer outer cheeks, normal creases under the eyes, and real lip texture; no macro pores at this framing. Hair falls in uneven strands with a few flyaways. Makeup and clothing look believable. One full-bleed {RATIO} photo: no collage, no text, no watermark. Avoid skin-smoothing, waxy skin, porcelain teeth, glowing irises, a uniform pore overlay, helmet-like synthetic hair, and HDR-flattened night scenes.';
const SELFIE='Front-camera selfie at arm’s length with a slight wide-angle perspective; the arm is out of frame and the phone is never visible. Gentle phone sharpening and a readable background behind the shoulder. Only {she} appears in the frame.';
const FR={selfie:['tight framing from the crown of the head to the collarbones, face filling the upper two-thirds','close framing from the crown of the head to the upper chest, face in the upper half','chest-up framing, face in the upper third','held slightly above eye level, crown to collarbones','held slightly below eye level, chest-up','phone held straight above {her} face while lying down, head to chest'],
photo:['close-up, face in the upper half','chest-up, face in the upper third','waist-up, face in the upper third','hips-up, face in the upper third','knees-up, face in the upper third']};
const PACKS=[
{k:'core',n:'Everyday UGC',h:'Lifestyle, unboxing, product-in-hand. No extra module.',det:null},
{k:'sweat',n:'Sweat & fitness',h:'Gym, sportswear, drinks. Use no makeup.',det:['Sweat details','Pick 3–4. Never cut this sentence.',['clear beads of sweat on the forehead and upper lip','one drop running down the temple','shine on the forehead, nose and collarbones','small beads along the hairline','flushed cheeks and neck','wet baby hairs stuck to the forehead','hair damp at the roots','top darkened around the collar','a towel around the neck','lips parted, out of breath','breathing hard through the nose']]},
{k:'flaws',n:'Just woke up',h:'Bedding, skincare, coffee, home. Flaws stop it looking like an ad.',det:['Honest flaws','Pick 2–3.',['a pillow crease on the cheek','puffy eyelids','bed hair flattened on one side','faint dark circles','a small spot on the chin','dry lips','fine lines around the eyes','a few grey hairs']]},
{k:'skin',n:'Skin & freckles',h:'Skincare, sunscreen, natural beauty. Keep placement, density and size variation.',det:['Skin detail','Pick placement, density and variation.',['small darker freckles across the nose bridge and upper cheekbones','light freckles under the eyes','freckles on the neck and shoulders','freckles in mixed sizes, some darker','a light dusting rather than dense','sun spots on the cheekbones','a slightly sun-reddened nose','gap between the front teeth']]},
{k:'cold',n:'Cold & mist',h:'Hill country, travel, knitwear, hot drinks.',det:['Cold details','Pick 2–3.',['a pink nose and cheeks from the cold','a visible breath cloud','fine mist droplets on the hair and lashes','chapped lips','wind-flushed skin','mist drifting between the face and the lens']]},
{k:'same',n:'Same face (brand character)',h:'Make one reference photo, then attach it to every scene prompt so the face stays the same.',det:null}];
const SC={
core:[
['Kitchen unboxing','Sitting at a kitchen island at home, white tiles, a plant and a fruit bowl out of focus, a cardboard parcel on the counter','Afternoon window light from the left, lighting one side of the face','peeling the tape off the box and smiling at the camera, mid-laugh','photo',1],
['NYC crosswalk','Mid-crossing on a busy Manhattan street, yellow cabs, steam and brownstones blurred behind','Late-afternoon sun bouncing between buildings, warm on one cheek','glancing back over the shoulder with a half-smile, hair moving','photo',2],
['Paris café terrace','At a small round table on a Paris café terrace, wicker chairs, a crème and a croissant, Haussmann facade blurred','Soft open-shade daylight under the awning','laughing mid-sip, cup near the lips','photo',2],
['Tokyo neon night','On a Shibuya side street at night, neon signs and wet pavement out of focus','Mixed neon light, pink on one side and cool blue on the other; handheld night shot with sensor noise','a calm look into the lens, a faint smile','selfie',2],
['London rain','Under an umbrella beside a red phone box on a rainy London street, black cabs blurred','Flat grey daylight with soft reflections from the wet pavement','squinting slightly at the drizzle, a small grin','selfie',1],
['Santorini golden hour','On a whitewashed terrace in Oia, blue domes and the sea out of focus','Low golden sun from the left, lighting one side of the face and catching the hair','a grin with one eyebrow raised','selfie',0],
['Bali pool shade','At the edge of a villa pool under a frangipani tree, rice-field green blurred behind','Bright, even open-shade daylight with one small patch of sun on the shoulder','a soft smile, head tilted','selfie',1],
['Dubai rooftop sunset','On a rooftop terrace at sunset, the skyline and string lights out of focus','Warm pink-orange sunset light from in front, soft and even on the face','looking up into the lens with a closed-mouth smile, hair moving in the wind','selfie',3],
['Coffee shop window','At a coffee shop window bar, latte on the counter, street blurred outside','Soft daylight through the window from the right','looking up from the phone with a relaxed smile','photo',1],
['Car front seat','In the driver’s seat of a parked car, seatbelt on, dashboard and street blurred','Hard afternoon sun through the side window, one eye squinting','talking to the camera mid-sentence, eyebrows raised','selfie',2],
['Night flash in bed','In bed late at night, warm fairy lights out of focus on the wall, the rest of the room dark','Direct, flat phone flash on the face, small highlights on the forehead, nose and lips, a hard shadow behind the head, slight sensor noise','a small tired smile, chin resting on a forearm','selfie',0],
['Rainy window','In an armchair beside a rain-streaked window, cream wall and linen curtain out of focus','Cool grey daylight from the right, lighting one side of the face','head tilted, a small sleepy smile','selfie',1]],
sweat:[
['Garage gym','A home garage gym, brick-red wall and a punching bag out of focus','Hard daylight from the open garage door lighting one side of the face','looking into the lens, out of breath, a tired proud half-smile','selfie',0],
['Floor after yoga','Lying on a dark-grey mat on pale wooden floorboards, a rolled towel beside','Soft, even window light','looking up and laughing, eyes half closed, exhausted','selfie',5],
['After the last set','On a weights bench in a home gym, dumbbells and a bare concrete wall behind','Cool daylight from a high side window','a worn-out grin while catching breath','selfie',2],
['Central Park run','On a Central Park path at sunrise, trees and the skyline hazy behind','Low orange sun from behind, rim-lighting the cheek and hair','grinning with one eye half closed against the glare','selfie',4],
['Venice Beach outdoor gym','At an outdoor gym on the beach, palm trees and the boardwalk blurred','Hard midday sun from above, sweat catching the light','exhaling through the mouth, calm and satisfied','selfie',0],
['Boxing gym','In a boxing gym, ropes and heavy bags blurred, hand wraps on','Cool overhead skylight from above','catching breath with a fierce half-smile','photo',2]],
flaws:[
['Sun stripe on the pillow','Lying on one side on a white pillow under a white duvet','Low morning sun through the curtains making one warm stripe across the eye and cheek','squinting, a sleepy closed-mouth smile','selfie',5],
['Bonnet and a yawn','Sitting up against a cream headboard, a glass of water on the bedside table','Soft grey morning light from the right','mid-yawn, eyes nearly shut','selfie',2],
['Waiting for the kettle','Leaning on a kitchen counter, a steaming steel kettle and white tiles behind','Pale early light from the window over the sink','a flat stare, one eyebrow raised','selfie',2],
['Lights still on','Propped against pillows late at night, a cream bedside lamp behind','Direct flat phone flash on the face, the room dark beyond it, a hard shadow behind the head, slight sensor noise','deadpan, cheek resting on a fist','selfie',2],
['Frosted window','In an armchair by a frosted window with a wool blanket, bare winter garden outside','Cold blue-white dawn light from the left','a small, calm, just-awake smile','selfie',2]],
skin:[
['Amalfi straw hat','At a terrace table on the Amalfi Coast, lemons and the sea blurred behind','Midday sun through an open-weave straw hat throwing small dots of light and shade across the face','a lazy half-smile from under the brim','selfie',0],
['Bondi midday','Sitting on sand at Bondi Beach, turquoise water and a pale sky behind','Hard midday sun from high right, one eye squinting','a small closed-mouth smile, a strand of hair across the forehead','selfie',0],
['Provence fig tree','Under a fig tree in a walled garden in Provence','Midday sun in soft patches through the leaves','a calm look, the corner of the mouth lifting','selfie',0],
['Tulum palm shadows','On a jungle-hotel deck in Tulum, palms and a thatched roof blurred','Sun through palm fronds in soft moving patches across the face','laughing into the lens','selfie',0],
['Golden hour field','In a field of tall grass at golden hour','Low golden evening sun from the right','laughing, showing a slight gap in the teeth','selfie',0]],
cold:[
['Swiss ski terrace','On a mountain-hut terrace in the Swiss Alps, jagged peaks and deep blue sky behind','Hard midday sun from the left, snow bouncing light under the chin','grinning, tongue between teeth','selfie',2],
['Central Park snow','On a snowy Central Park path, bare trees and lamp posts blurred','Even overcast winter light','shrieking with laughter, eyes shut, shoulders up','selfie',1],
['Snowy forest','On a forest path in heavy snowfall, big flakes falling between the face and the lens','Flat white daylight','close-lipped smile, blinking a flake off the lashes','selfie',1],
['Vienna Christmas market','At a Christmas market at night, stalls and warm string lights blurred','Warm stall lights from the side; handheld night snapshot with noise and mixed white balance','laughing while breathing out a visible cloud, holding a mug','selfie',2],
['Reykjavik harbour','On a windy harbour in Reykjavik, coloured houses and grey sea behind','Cold low sun from the right','squinting into the wind, hair across the face, grinning','selfie',2]],
same:[
['Beach','On a sunny shoreline, blue sea behind','Hard midday sun from high left','laughing, one hand shading the eyes, squinting; wet hair pushed back','photo',3],
['Paris dinner','In a candlelit Paris bistro, dark background with soft bokeh, a glass on the table','Warm candlelight from below','chin on hand, smiling','photo',2],
['Morning coffee','At a marble terrace table with a cup of coffee, plants behind','Low warm morning sun from the left','holding the cup and smiling, hair in a low bun','photo',2],
['Road trip','In the passenger seat of a car, window open, desert road blurred outside','Golden evening sun through the window','turning toward the lens and grinning, hair wind-blown, sunglasses in the hair','photo',1],
['NYC street','On a SoHo sidewalk, cast-iron buildings blurred','Late-afternoon sun from the right','walking toward the camera mid-laugh','photo',3],
['Gym','In a bright, empty gym studio','Cool daylight from windows on the right','catching breath with a half-smile, towel over the shoulder, flushed cheeks','photo',2]]};
const $=id=>document.getElementById(id);
const RATIOS=['1:1','4:5','3:4','2:3','9:16','16:9','3:2','21:9'];
const orient=r=>{const [w,h]=r.split(':').map(Number);return w===h?'square '+r:(w<h?'vertical ':'horizontal ')+r};
const clothB={text:''},clothF={text:''};
const realFor=r=>REAL.replace('{RATIO}',orient(r));
const st={pack:'core',scene:0,shot:'photo',det:[],ratio:'3:4',fratio:'3:4'};
try{Object.assign(st,JSON.parse(localStorage.getItem('gps_rs_state')||'{}'))}catch(e){}
const IDS=['age','gender','nat','skin','hair','eyes','mark','makeup','wear','place','light','expr','frame'];
try{const v=JSON.parse(localStorage.getItem('gps_rs_fields')||'{}');IDS.forEach(i=>{if(v[i]!=null&&i!=='frame')$(i).value=v[i]})}catch(e){}
const pr=()=>$('gender').value==='man'?{she:'he',her:'his',She:'He',Her:'His'}:{she:'she',her:'her',She:'She',Her:'Her'};
const sub=s=>{const p=pr();return s.replace(/\{(she|her|She|Her)\}/g,(m,k)=>p[k])};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pack=()=>PACKS.find(p=>p.k===st.pack);
function chips(el,items,on,click){$(el).innerHTML=items.map((t,i)=>`<button type="button" class="chip" data-i="${i}" aria-pressed="${on(i)}">${esc(t)}</button>`).join('');$(el).onclick=e=>{const b=e.target.closest('.chip');if(b)click(+b.dataset.i)}}
function fillFrames(keep){const f=$('frame'),old=f.value;f.innerHTML=FR[st.shot].map(x=>`<option>${esc(sub(x))}</option>`).join('');if(keep&&[...f.options].some(o=>o.value===old))f.value=old}
function applyScene(i){const s=SC[st.pack][i];if(!s)return;st.scene=i;$('place').value=s[1];$('light').value=s[2];$('expr').value=s[3];st.shot=s[4];fillFrames(false);$('frame').selectedIndex=Math.min(s[5],$('frame').options.length-1)}
function drawControls(){
 chips('packs',PACKS.map(p=>p.n),i=>PACKS[i].k===st.pack,i=>{st.pack=PACKS[i].k;st.det=[];if(st.pack==='sweat'||st.pack==='flaws')$('makeup').value='no makeup';if(st.pack==='skin')$('makeup').value='bare lips, no makeup';applyScene(0);drawControls();render()});
 $('packHint').textContent=pack().h;
 chips('scenes',[...SC[st.pack].map(s=>s[0]),'+ Custom scene'],i=>i===st.scene||(st.scene===-1&&i===SC[st.pack].length),i=>{if(i===SC[st.pack].length){st.scene=-1;$('place').value='';$('light').value='';$('expr').value='';$('place').focus()}else applyScene(i);drawControls();render()});
 chips('ratiosB',RATIOS,i=>RATIOS[i]===st.ratio,i=>{st.ratio=RATIOS[i];drawControls();render()});
 const d=pack().det;$('detBox').hidden=!d;
 if(d){$('detTitle').textContent='4. '+d[0];$('detSub').textContent=d[1];chips('dets',d[2],i=>st.det.includes(i),i=>{st.det=st.det.includes(i)?st.det.filter(x=>x!==i):[...st.det,i];drawControls();render()})}
 chips('shots',['Photographer shot','Selfie'],i=>(i?'selfie':'photo')===st.shot,i=>{st.shot=i?'selfie':'photo';fillFrames(false);$('frame').selectedIndex=st.shot==='selfie'?0:1;drawControls();render()});
}
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const end=s=>{s=s.trim();return s&&!/[.!?]$/.test(s)?s+'.':s};
function identity(){const p=pr(),v=i=>$(i).value.trim();
 let s=`A ${v('age')}-year-old ${v('nat')?v('nat')+' ':''}${v('gender')} with ${v('skin')} skin, ${v('hair')}, ${v('eyes')} eyes`;
 if(v('mark'))s+=`, ${v('mark')}`;
 const d=pack().det;if(d&&st.pack==='skin'&&st.det.length)s+=`, ${st.det.map(i=>d[2][i]).join(', ')}`;
 return s+`; ${v('makeup')}.`}
function build(){const p=pr(),d=pack().det,parts=[identity()];
 if(d&&st.pack!=='skin'&&st.det.length)parts.push(cap(st.det.map(i=>d[2][i]).join(', '))+'.');
 parts.push(`${p.She} wears ${end($('wear').value)}`);
 parts.push(end(cap($('place').value)));
 parts.push(st.shot==='selfie'?`Arm’s-length front-camera selfie, ${$('frame').value}; ${p.she} is alone in the frame.`:`The photographer stands at ${p.her} eye level about 1.5 m away; ${$('frame').value}.`);
 parts.push('Light: '+end($('light').value));
 parts.push(end(cap($('expr').value)));
 if(st.shot==='selfie')parts.push(sub(SELFIE));
 return parts.join(' ')}
function setTags(el,arr){$(el).innerHTML=arr.map(t=>`<span>${esc(t)}</span>`).join('')}
function render(){
 const body=build();const cloth=!!clothB.text;$('txt').innerHTML=esc(body)+'\n\n<b>'+esc(realFor(st.ratio))+'</b>';
 const same=st.pack==='same';$('refPanel').hidden=!same;$('mainPanel').style.marginTop=same?'16px':'0';
 $('mainTitle').textContent=same?'Step 2 · Scene prompt (attach the reference)':'Your prompt';
 setTags('mainSet',same?['GPT Image 2.6',orient(st.ratio),cloth?'Attach face + clothing photos':'Attach reference photo']:cloth?['GPT Image 2.6',orient(st.ratio),'Attach the clothing photo']:['Realism Pro',orient(st.ratio),'No reference needed']);
 if(same){const p=pr();const r=`${identity()} ${p.She} wears a plain white t-shirt and a thin gold chain. ${p.She} stands straight-on against a plain warm-grey wall. The photographer stands at ${p.her} eye level about 1.5 m away; framed from head to waist, shot on the main 1x phone camera. Light: soft window light from the left. A calm, faint smile, looking into the lens.`;
  $('refTxt').innerHTML=esc(r)+'\n\n<b>'+esc(realFor('3:4'))+'</b>';setTags('refSet',['Realism Pro','3:4 vertical','Make once, reuse']);$('refTxt').dataset.t=r+'\n\n'+realFor('3:4')}
 $('txt').dataset.t=body+'\n\n'+realFor(st.ratio);
 try{localStorage.setItem('gps_rs_state',JSON.stringify(st));const v={};IDS.forEach(i=>v[i]=$(i).value);localStorage.setItem('gps_rs_fields',JSON.stringify(v))}catch(e){}
}
async function copy(t){try{await navigator.clipboard.writeText(t);$('msg').textContent='Copied.'}catch(e){$('msg').textContent='Copy blocked here; select the text instead.'}setTimeout(()=>$('msg').textContent='',2500)}
$('copy').onclick=()=>copy($('txt').dataset.t);$('copy2').onclick=()=>copy($('txt').dataset.t);
$('copyRef').onclick=()=>copy($('refTxt').dataset.t);
$('shuffle').onclick=()=>{const n=SC[st.pack].length;let i=Math.floor(Math.random()*n);if(n>1&&i===st.scene)i=(i+1)%n;applyScene(i);const d=pack().det;if(d){const pool=d[2].map((_,j)=>j).sort(()=>Math.random()-.5);st.det=pool.slice(0,3)}drawControls();render()};
IDS.forEach(i=>$(i).addEventListener('input',()=>{if(i==='gender')fillFrames(true);render()}));
if(!SC[st.pack])st.pack='core';
const saved=(()=>{try{return JSON.parse(localStorage.getItem('gps_rs_fields')||'null')}catch(e){return null}})();
fillFrames(false);
if(!saved||!saved.place)applyScene(st.scene||0);else{const i=FR[st.shot].map(sub).indexOf(saved.frame);if(i>=0)$('frame').selectedIndex=i}
drawControls();render();

const EX=[
 ['Low angle courier handover','A courier in a rain jacket handing a parcel to an elderly woman at her front door, rainy evening in a quiet suburb','low angle from knee height looking up','iPhone 0.5x ultra-wide, stretched edges','','relieved, friendly','image','ugc'],
 ['Drone over lavender','Woman in a white linen dress walking through rows of lavender in Provence, holding a straw basket','drone shot from about 30 m high, looking down at an angle','DJI drone camera, high and stable','late golden hour','calm, dreamy','image','pro'],
 ['POV street food','My hand holding a paper tray of tacos at a busy night market stall, the cook flipping tortillas behind','POV first-person, the viewer’s own hands in the bottom of the frame','iPhone 1x main camera, natural phone look','','hungry, lively','video','ugc'],
 ['Mirror outfit check','Mum showing her toddler’s new summer dress in a bedroom mirror, the child twirling','mirror selfie, phone visible in the reflection','iPhone 1x main camera, natural phone look','soft window light','proud, happy','image','ugc']];
const R='#e5322d';
const fig=(x,y,s=1)=>`<circle cx="${x}" cy="${y}" r="${4*s}" fill="currentColor"/><rect x="${x-4*s}" y="${y+5*s}" width="${8*s}" height="${14*s}" rx="${3*s}" fill="currentColor"/>`;
const cam=(x,y,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-6" y="-4" width="12" height="8" rx="2" fill="${R}"/><circle cx="6" cy="0" r="2.4" fill="${R}"/></g>`;
const ray=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${R}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
const gnd='<line x1="4" y1="56" x2="60" y2="56" stroke="currentColor" stroke-opacity=".35"/>';
const frm=(t='')=>`<rect x="6" y="8" width="52" height="48" rx="4" fill="none" stroke="currentColor" stroke-opacity=".5" ${t}/>`;
const svg=b=>`<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">${b}</svg>`;
const cone=(deg,label,extra='')=>{const a=deg/2*Math.PI/180,L=44,dx=L*Math.cos(a),dy=L*Math.sin(a);return svg(`<path d="M10 32 L${10+dx} ${32-dy} A${L} ${L} 0 0 1 ${10+dx} ${32+dy} Z" fill="${R}" fill-opacity=".16" stroke="${R}" stroke-width="1.4"/><rect x="3" y="27" width="9" height="10" rx="2" fill="currentColor"/>${extra}<text x="3" y="60" font-size="10" font-weight="600" font-family="Inter,sans-serif" fill="currentColor">${label}</text>`)};
const ANG=[
['Eye level','eye level, lens at the subject’s eye height, straight-on',svg(gnd+fig(44,18)+cam(14,22)+ray(20,22,38,22))],
['Low angle','low angle from knee height looking up',svg(gnd+fig(44,18)+cam(14,46,-35)+ray(20,43,40,22))],
['Worm’s-eye','worm’s-eye from the ground pointing steeply up',svg(gnd+fig(40,16)+cam(20,52,-60)+ray(23,47,37,22))],
['High angle','high angle from about two metres above looking down',svg(gnd+fig(44,30)+cam(14,10,30)+ray(20,13,40,30))],
['Top-down','top-down bird’s-eye, camera pointing straight down',svg(gnd+`<ellipse cx="32" cy="50" rx="9" ry="5" fill="currentColor"/><circle cx="32" cy="50" r="3.5" fill="var(--soft)"/>`+cam(32,9,90)+ray(32,15,32,42))],
['Drone','drone shot from about 30 m high, looking down at an angle',svg(gnd+`<g fill="${R}"><rect x="12" y="10" width="14" height="5" rx="2"/><circle cx="10" cy="9" r="3.5" fill-opacity=".5"/><circle cx="28" cy="9" r="3.5" fill-opacity=".5"/></g>`+fig(46,46,.45)+ray(19,16,45,44))],
['Dutch angle','Dutch angle, horizon tilted about 20 degrees',svg(`<g transform="rotate(-18 32 32)">${frm()}${fig(32,22)}<line x1="6" y1="46" x2="58" y2="46" stroke="currentColor" stroke-opacity=".4"/></g>`)],
['Over-the-shoulder','over-the-shoulder, a blurred shoulder in the foreground',svg(frm()+fig(42,20,.8)+`<path d="M6 56 C6 36 14 30 22 30 C30 30 32 40 32 56 Z" fill="currentColor" fill-opacity=".35"/><circle cx="20" cy="24" r="8" fill="currentColor" fill-opacity=".35"/>`)],
['POV','POV first-person, the viewer’s own hands in the bottom of the frame',svg(frm()+`<path d="M14 56 L20 40 L26 40 L28 56Z M50 56 L44 40 L38 40 L36 56Z" fill="currentColor" fill-opacity=".55"/><rect x="24" y="34" width="16" height="8" rx="2" fill="${R}"/>`)],
['Through a window','through a window from outside, frame and reflections in the foreground',svg(`<rect x="8" y="8" width="48" height="48" fill="none" stroke="currentColor" stroke-width="3"/><line x1="32" y1="8" x2="32" y2="56" stroke="currentColor" stroke-width="3"/><line x1="8" y1="32" x2="56" y2="32" stroke="currentColor" stroke-width="3"/>`+fig(44,38,.7)+`<line x1="12" y1="12" x2="22" y2="22" stroke="${R}" stroke-opacity=".6"/>`)],
['Mirror selfie','mirror selfie, phone visible in the reflection',svg(`<rect x="14" y="6" width="36" height="52" rx="16" fill="none" stroke="currentColor" stroke-width="2"/>`+fig(32,20)+`<rect x="36" y="22" width="7" height="11" rx="1.5" fill="${R}"/>`)],
['Front selfie','arm’s-length front-camera selfie, phone not visible',svg(fig(24,22)+`<path d="M28 30 L46 22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="45" y="14" width="7" height="12" rx="1.5" fill="${R}"/>`+ray(45,20,30,21))],
['CCTV corner','CCTV-style view from a high ceiling corner, wide and slightly distorted',svg(`<path d="M4 4 L18 4 L18 10 L4 10Z" fill="${R}"/>`+gnd+fig(40,34,.7)+ray(16,10,38,34))],
['Close-up hands','extreme close-up of the hands and the product',svg(frm()+`<path d="M12 50 C16 36 24 32 30 34 L42 30 C46 29 47 33 44 35 L36 38 L50 38 C53 38 53 42 50 42 L34 44 C26 46 22 52 20 56Z" fill="currentColor" fill-opacity=".6"/><rect x="38" y="18" width="14" height="12" rx="2" fill="${R}"/>`)],
['Wide establishing','wide establishing shot, the person small in the place',svg(gnd+`<path d="M6 56 L6 34 L16 34 L16 56 M18 56 L18 26 L28 26 L28 56 M46 56 L46 30 L58 30 L58 56" fill="currentColor" fill-opacity=".3"/>`+fig(36,44,.4))]];
const LEN=[
['iPhone 0.5x','iPhone 0.5x ultra-wide, stretched edges',cone(110,'0.5x')],
['iPhone 1x','iPhone 1x main camera, natural phone look',cone(72,'1x')],
['iPhone 2x','iPhone 2x, flattering natural perspective',cone(44,'2x')],
['iPhone 5x','iPhone 5x telephoto, background compressed',cone(18,'5x')],
['Front camera','iPhone front camera, slight wide-angle',svg(`<rect x="22" y="6" width="22" height="40" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="33" cy="11" r="2.4" fill="${R}"/>`+`<circle cx="33" cy="27" r="7" fill="currentColor" fill-opacity=".4"/><text x="33" y="60" font-size="10" font-family="Inter,sans-serif" text-anchor="middle" fill="currentColor">selfie</text>`)],
['Macro mode','iPhone macro mode, tiny details very close',svg(`<circle cx="26" cy="26" r="14" fill="none" stroke="${R}" stroke-width="2.5"/><line x1="36" y1="36" x2="48" y2="48" stroke="${R}" stroke-width="4" stroke-linecap="round"/><circle cx="26" cy="26" r="5" fill="currentColor" fill-opacity=".5"/><text x="32" y="62" font-size="10" font-family="Inter,sans-serif" text-anchor="middle" fill="currentColor">macro</text>`)],
['35mm','35mm full-frame camera, documentary look',cone(54,'35mm')],
['85mm f/1.8','85mm f/1.8, soft creamy background blur',cone(28,'85mm',`<circle cx="50" cy="18" r="3" fill="currentColor" fill-opacity=".3"/><circle cx="56" cy="26" r="2.4" fill="currentColor" fill-opacity=".3"/><circle cx="52" cy="40" r="3.4" fill="currentColor" fill-opacity=".3"/>`)],
['200mm','200mm telephoto from far away, strong compression',cone(12,'200mm')],
['Drone camera','DJI drone camera, high and stable',svg(`<g fill="${R}"><rect x="22" y="26" width="20" height="8" rx="3"/><circle cx="16" cy="22" r="6" fill-opacity=".45"/><circle cx="48" cy="22" r="6" fill-opacity=".45"/></g><circle cx="32" cy="38" r="3" fill="currentColor"/><text x="32" y="60" font-size="10" font-family="Inter,sans-serif" text-anchor="middle" fill="currentColor">drone</text>`)],
['GoPro','GoPro action camera, fisheye edges, chest or helmet mount',svg(`<rect x="16" y="16" width="32" height="24" rx="4" fill="currentColor" fill-opacity=".8"/><circle cx="38" cy="28" r="7" fill="${R}"/><path d="M8 50 Q32 40 56 50" stroke="currentColor" stroke-opacity=".5"/><text x="32" y="62" font-size="10" font-family="Inter,sans-serif" text-anchor="middle" fill="currentColor">action</text>`)],
['Disposable + flash','disposable film camera with direct flash, grain and harsh shadows',svg(`<rect x="12" y="20" width="40" height="22" rx="3" fill="currentColor" fill-opacity=".8"/><circle cx="26" cy="31" r="6" fill="var(--soft)"/><rect x="40" y="24" width="8" height="5" fill="#ffd34d"/><path d="M44 18 L48 8 M50 20 L58 12 M38 18 L36 8" stroke="#ffd34d" stroke-width="2"/><text x="32" y="60" font-size="10" font-family="Inter,sans-serif" text-anchor="middle" fill="currentColor">film</text>`)]];
function tiles(el,inp,list){const draw=()=>{const v=$(inp).value.trim();$(el).innerHTML=list.map((t,i)=>`<button type="button" class="tile" data-i="${i}" aria-pressed="${v===t[1]}" title="${esc(t[1])}">${t[2]}<span>${esc(t[0])}</span></button>`).join('')};
 $(el).onclick=e=>{const b=e.target.closest('.tile');if(!b)return;const t=list[+b.dataset.i];$(inp).value=$(inp).value.trim()===t[1]?'':t[1];draw()};
 $(inp).addEventListener('input',draw);draw();return draw}
const dA=tiles('tAngle','fAngle',ANG),dL=tiles('tLens','fLens',LEN);
$('exs').innerHTML=EX.map((e,i)=>`<button type="button" data-i="${i}">${esc(e[0])}</button>`).join('');
$('exs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=EX[+b.dataset.i];[$('idea').value,$('fAngle').value,$('fLens').value,$('fLight').value,$('fMood').value,$('fOut').value,$('fStyle').value]=x.slice(1);dA();dL()};
const RULES=`You write image and video generation prompts for a creative studio that makes content for brands worldwide. Turn the user's idea into ONE prompt that looks like a real, unedited photo or real footage.

HARD RULES
1. Keep every detail the user gave, exactly: person, product, place, action, camera angle, lens, light, mood. Never swap their camera angle or lens for a different one. Any angle is allowed (low, worm's-eye, drone, Dutch, top-down, POV, mirror, telephoto, CCTV...).
2. Make the camera physical and real: say the device or lens, camera height and distance, which way it points, the framing, and where the face sits in the frame. For phone UGC use iPhone language (1x main camera, 0.5x ultra-wide, front camera; not portrait mode). For "real camera" style name a real camera or lens.
3. Fill only what is missing, sensibly. Match people, places and details to what the user describes, anywhere in the world; if nothing is given, choose a believable person and real place that fit the idea.
4. Write in this order as natural sentences: person (age, heritage, skin tone, hair, eyes, one small real mark, makeup or none) -> clothes (plain, no logos unless it is the user's product) -> place with soft background details -> camera -> one light sentence (a real source, its direction, what it does to the face) -> the moment and a live expression (never a posed model pout) -> one realism detail that fits (sweat, a pillow crease, freckles, breath in cold, wet hair from rain...) -> the realism block.
5. Realism block, always at the end, adapted to the camera used: unretouched skin with natural colour variation, slight sheen on the forehead or nose, softer outer cheeks, normal under-eye creases, real lip texture, no macro pores unless it is a macro shot; hair in uneven strands with flyaways; believable clothes; light only from real sources, no studio fill, uneven shading on the face; one full-bleed photo, no collage, text or watermark. Avoid skin-smoothing, waxy skin, porcelain teeth, glowing irises, uniform pore overlay, helmet-like hair, HDR look. At night: handheld noise and mixed white balance.
6. Video: also give the subject's motion, ONE camera movement with its speed, 5-8 seconds, and the real ambient sound. Keep it handheld-real if UGC.
7. Product names and packs the user mentions must appear clearly but naturally, held or placed as in real life.
8. If a clothing description from an uploaded photo is given, dress the person in exactly that garment and say to attach the photo as a reference.
9. Use the aspect ratio the user picked and describe the framing to fit it.

Return JSON only, no other text:
{"prompt":"the full prompt","model":"Realism Pro for people/UGC images; GPT Image 2.6 if a reference image or readable packaging text matters; Kling or Veo for video","aspect":"the ratio the user picked","elements":{"subject":"","environment":"","camera":"","lighting":"","mood":"","style":""},"notes":"one short sentence on what you added or assumed"}
Each elements value: 12 words or fewer.`;
let sampleFn=null,busy=null;
sampleFn=RSAI.available()?RSAI.sampler():null;if(!sampleFn){$('goAI').disabled=true;$('aiState').innerHTML='Connect AI first: link a Gemini or OpenAI key, or a backend, in <a href="index.html#connectAI">Connect AI on the Builder</a>. The step-by-step builder below works without it.'}
async function runAI(again){
 const idea=$('idea').value.trim();if(!idea){$('aiState').textContent='Write your idea first.';$('idea').focus();return}
 if(!sampleFn){$('aiState').textContent='Connect AI on the Builder page first.';return}
 if(busy)busy.abort();busy=new AbortController();
 const ask=`${RULES}\n\nUSER INPUT\nIdea: ${idea}\nCamera angle / shot: ${$('fAngle').value.trim()||'(choose the most natural)'}\nLens or camera: ${$('fLens').value.trim()||'(choose to fit the shot style)'}\nLight: ${$('fLight').value.trim()||'(choose a real source)'}\nMood: ${$('fMood').value.trim()||'(choose)'}\nAspect ratio: ${st.fratio}${clothF.text?'\nClothing (from uploaded photo): '+clothF.text:''}\nOutput: ${$('fOut').value}\nShot style: ${{ugc:'real phone UGC',pro:'real camera, ad or editorial',any:'choose what fits'}[$('fStyle').value]}${again?'\nWrite a fresh variation: different person details, light moment and expression, same user inputs.':''}`;
 $('goAI').disabled=true;$('aiAgain').disabled=true;$('aiState').textContent='Writing your prompt…';
 try{
  let r=await sampleFn.json(ask,{signal:busy.signal,modelTier:'default',cache:!again});
  if(typeof r==='string'){try{r=JSON.parse(r)}catch(e){r={prompt:r}}}
  $('aiOut').hidden=false;$('aiTxt').textContent=r.prompt||'';
  setTags('aiSet',[r.model||'',r.aspect||'',$('fOut').value==='video'?'Video':'Image'].filter(Boolean));
  const el=r.elements||{};$('aiEls').innerHTML=['subject','environment','camera','lighting','mood','style'].map(k=>`<div><b>${k[0].toUpperCase()+k.slice(1)}</b>${esc(el[k]||'—')}</div>`).join('');
  $('aiNote').textContent=r.notes?'Added: '+r.notes:'';
  $('aiState').textContent='';try{localStorage.setItem('gps_rs_last',JSON.stringify(r))}catch(e){}
  $('aiOut').scrollIntoView({behavior:'smooth',block:'nearest'});
 }catch(e){if(e&&e.name==='AbortError')return;$('aiState').textContent=e&&e.code==='rate_limited'?'Too many requests. Wait a minute and try again.':e&&e.code==='not_granted'?(e&&e.message)||'Connect AI on the Builder page first.':(e&&e.message)||'Something went wrong. Try again.'}
 finally{$('goAI').disabled=!sampleFn;$('aiAgain').disabled=false}
}
$('goAI').onclick=()=>runAI(false);$('aiAgain').onclick=()=>runAI(true);
$('aiCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('aiTxt').textContent);$('aiMsg').textContent='Copied.'}catch(e){$('aiMsg').textContent='Copy blocked; select the text.'}setTimeout(()=>$('aiMsg').textContent='',2500)};

function drawFR(){chips('ratiosF',RATIOS,i=>RATIOS[i]===st.fratio,i=>{st.fratio=RATIOS[i];drawFR()})}drawFR();
async function describeCloth(file,o,ids,after){
 const [img,msg,x]=ids.map($);
 if(!file)return;if(file.size>8e6){msg.textContent='That photo is too large. Use one under 8 MB.';return}
 img.src=URL.createObjectURL(file);img.hidden=false;x.hidden=false;
 if(!sampleFn){msg.textContent='Connect AI on the Builder page to read photos, or describe the garment yourself.';return}
 try{const lim=await sampleFn.limits();if(!lim||!lim.images){msg.textContent='Image reading is not available in this view.';return}}catch(e){}
 msg.textContent='Reading the garment…';
 try{const r=await sampleFn('Describe the main garment(s) in this photo for an image-generation prompt, in one phrase of at most 35 words: type, colour, fabric, fit, length, neckline and sleeves, pattern and any visible details such as buttons or trims. Plain words. No brand names unless printed text is clearly visible. Start in lowercase with "a" or "an". Return only the phrase.',{images:[file],modelTier:'quick'});
  o.text=(r.text||'').trim().replace(/^["']|["'.]$/g,'');msg.textContent='Read: '+o.text;after()}
 catch(e){msg.textContent=e&&e.code==='rate_limited'?'Too many requests. Wait a minute.':'Could not read the photo. Describe the garment yourself.'}}
$('clothB').onchange=e=>describeCloth(e.target.files[0],clothB,['clothBImg','clothBMsg','clothBX'],()=>{$('wear').value=clothB.text;render()});
$('clothF').onchange=e=>describeCloth(e.target.files[0],clothF,['clothFImg','clothFMsg','clothFX'],()=>{});
$('clothBX').onclick=()=>{clothB.text='';$('clothB').value='';$('clothBImg').hidden=true;$('clothBX').hidden=true;$('clothBMsg').textContent='Claude describes the garment into the Clothes field. Attach the same photo as a reference when you generate.';render()};
$('clothFX').onclick=()=>{clothF.text='';$('clothF').value='';$('clothFImg').hidden=true;$('clothFX').hidden=true;$('clothFMsg').textContent='Claude reads the garment and dresses the person in it.'};
}
