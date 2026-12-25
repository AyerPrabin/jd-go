const $=s=>document.querySelector(s), modal=$('dialog'), input=$('#search input')
const paths=[
'M3 20V5m0 12h18v3m0-3v-5q0-2-2-2H10v7M3 14h7M6.5 8a2 2 0 1 0 .01 0',
'M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 3-5 11h5',
'M3 17v-6l3-6h12l3 6v6H3Zm0-6h18M5 17v3m14-3v3M6 14h2m8 0h2',
'M12 2 2 7v10l10 5 10-5V7L12 2ZM2 7l10 5 10-5M12 12v10M7 4.5l10 5v4',
'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 .01 0',
'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
'M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6Z',
'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
'M10 3a7 7 0 1 0 .01 0M15 15l6 6']
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'
const cats=['Stays','Food','Rides','Parcels'],colors=['ffede1 e64a05','e4f6e9 128054','e7f1ff 2467c9','f1eaff 7946c4']
const data=[
['Courtyard Retreat','Private room · 2 guests',1800,'night',0,4.9],
['Garden Studio','Entire home · 3 guests',3200,'night',0,4.8],
['Steamed momo','Momo House · 20–30 min',180,'plate',1,4.9],
['Chicken biryani','Spice Kitchen · 30–40 min',320,'plate',1,4.7],
['Private car','4 seats · Distance fare',280,'trip',2,4.9],
['Express parcel','Envelope or box',70,'delivery',3,4.8]]
let tab=0,cat=-1,town=["Mahendranagar","Dhangadhi","Jhalari"].includes(sessionStorage.area)?sessionStorage.area:'Mahendranagar',saved=JSON.parse(localStorage.saved||'[]'),activity=JSON.parse(sessionStorage.activity||'[]')
const money=n=>'Rs '+n.toLocaleString('en-US')
const art=i=>'<div class=art style="--pos:'+(i%2*100)+'% '+Math.floor(i/2)*50+'%"></div>'
function home(t=0,c=-1){tab=t;cat=c;input.value='';$('#city').innerHTML=icon(4)+town+' ⌄'
$('nav').innerHTML=['Explore','Saved','Activity'].map((x,i)=>'<button class="'+(t===i?'active':'')+'" onclick="home('+i+')">'+icon(i+5)+x+'</button>').join('')
$('nav').innerHTML+='<a href=rider.html>'+icon(2)+'Rider</a>'
$('#services').innerHTML=[2,3,0,1].map(i=>'<button style="--bg:#'+colors[i].replace(' ',';--ink:#')+'" class="'+(c===i?'active':'')+'" onclick="home(0,'+(c===i?-1:i)+')">'+icon(i)+'<span>'+cats[i]+'<sub>'+['Rooms & homes','Local dishes','Bike, auto & car','Door to door'][i]+'</sub></span></button>').join('')
$('#hero').hidden=t!==0||c!==-1
$('#transport').hidden=c<2
$('#feed').hidden=c>=2
$('#trips').hidden=t!==2
if(c>=2){chooseService(c===3);route()}
$('#search').style.display=t===2?'none':'flex'
list()
}
function sample(){pickup.value=town==='Dhangadhi'?'Dhangadhi Bus Park':town==='Jhalari'?'Jhalari':'Mahendranagar Bus Park';destination.value=town==='Dhangadhi'?'Dhangadhi Airport':'Mahakali Hospital';route()}
function transportCards(){
return demo.trips.filter(t=>t.user===(demo.user||'Guest')).map(t=>{
const card=make('article','')
card.innerHTML='<div class=photo>'+art(t.kind==='Parcel'?5:4)+'</div>'
const link=make('a',['Completed','Cancelled'].includes(t.status)?'Trip history':'Manage trip')
link.href=link.textContent==='Trip history'?'user-history.html':'user.html'
link.className='manage'
card.append(make('b',t.kind+' · '+t.status),make('p',t.from+' to '+t.to),make('span',t.option+' · '+money(t.price)),link)
return card.outerHTML
}).join('')
}
function list(){let q=input.value.trim().toLowerCase()
$('#results').textContent=tab?['','Saved','Activity'][tab]:q?'Search results':cats[cat]||'Popular near you'
$('#cards').innerHTML=tab===2?transportCards()+activity.map(bookingCard).join('')||'<p>No demo bookings yet.</p>':[0,2,4,5,1,3].map(i=>{
let [name,desc,price,unit,c,r]=data[i],liked=saved.includes(i)
if(tab&&!liked||cat>=0&&cat!==c||!(name+' '+desc+' '+cats[c]+' '+['hotel airbnb','airbnb apartment','dumplings','rice','ride car','courier package'][i]).toLowerCase().includes(q))return ''
return '<article><button onclick="detail('+i+')"><div class=photo>'+art(i)+'</div><span class=rating><span>★</span> '+r+'</span><b>'+name+'</b><p>'+desc+'</p><b>'+(c>=2?'From ':'')+money(price)+'</b> / '+unit+'</button><button aria-label="Save '+name+'" aria-pressed="'+liked+'" class="heart '+(liked?'liked':'')+'" onclick="save('+i+')">'+icon(6)+'</button></article>'}).join('')||'<p>'+(tab&&!saved.length?'Tap a heart to save a favourite.':'No matches. Try another search.')+'</p>'}
function save(i){saved=saved.includes(i)?saved.filter(n=>n!==i):[...saved,i];localStorage.saved=JSON.stringify(saved);list()}
function show(html){modal.innerHTML=html+'<button class=close aria-label="Close" onclick="modal.close()">✕</button>';modal.showModal();modal.scrollTop=0}
function locationPicker(){show('<h2>Choose a city</h2><p>Explore sample listings in western Nepal.</p>'+['Mahendranagar','Dhangadhi','Jhalari'].map(x=>'<button style="padding:14px" onclick="town=sessionStorage.area=this.textContent;modal.close();home()">'+x+'</button>').join(''))}
function detail(i){if(i>=4){home(0,i-2);if(i===4){byId('trip').elements.choice.value=2;updatePrice()}window.scrollTo(0,0);return}let [name,desc,price,unit,c]=data[i],today=new Date().toLocaleDateString('sv-SE')
const field=(label,html)=>'<label>'+label+html+'</label>',select=(arr,id)=>'<select name='+id+'>'+arr.map(x=>'<option>'+x+'</option>').join('')+'</select>'
const stops=['Bus Park','Main Market','Hospital','Campus Road']
show('<div class=photo>'+art(i)+'</div><h2>'+name+'</h2><p>'+town+' · '+desc+'</p><form>'+(c===0?field('Check-in','<input type=date required min='+today+' value='+today+'>')+field('Guests',select(i?[1,2,3]:[1,2],'guests')):c>=2?field('Pickup',select(stops,'start')):'')+(c?field(c===2?'Destination':'Deliver to',select([...stops.slice(1),stops[0]],'end')):'')+(c<2?field(c?'Plates':'Nights','<input name=qty type=number required min=1 max=30 value=1>'):field(c===2?'Passengers':'Parcel size',select(c===2?[1,2,3,4]:['Documents','Small box','Medium box'],'size')))+'<p id=total></p><button class=cta>Review</button></form>')
let f=$('dialog form'),total
f.oninput=()=>{total=price*Number(f.elements.qty?.value||1);$('#total').textContent='Demo total · '+money(total);if(c>=2)f.elements.end.setCustomValidity(f.elements.start.value===f.elements.end.value?'Choose a different destination.':'')};f.oninput()
f.onsubmit=e=>{e.preventDefault();let summary=[...f.querySelectorAll('label')].map(l=>l.firstChild.textContent+' · '+l.lastChild.value).join('<br>')
if(!c){let end=new Date(f.querySelector('input').value+'T12:00:00');end.setDate(end.getDate()+Number(f.elements.qty.value));summary+='<br>Check-out · '+end.toLocaleDateString('en-GB')}f.hidden=true;let review=document.createElement('section');f.after(review);review.innerHTML='<p>'+summary+'</p><b>Total · '+money(total)+'</b><p>Simulation only. No payment or real request.</p><button class=cta>Confirm demo</button><button style="margin:15px auto" id=edit>Edit details</button>'
$('#edit').onclick=()=>{review.remove();f.hidden=false}
review.querySelector("button").onclick=()=>{jdNotice(name+' · '+(c?'Order placed':'Stay confirmed'),town+' · '+money(total))
activity.unshift({i,total,town,summary,stage:0,date:new Date().toLocaleDateString('en-GB')});sessionStorage.activity=JSON.stringify(activity);show('<h2>Demo confirmed</h2><p>'+name+' · '+money(total)+'<br>Saved in Activity for this tab. No charge was made.</p><button class=cta onclick="modal.close();home(2)">View activity</button>')}}}
home(location.hash==='#activity'?2:0,repeat?(repeat.kind==='Parcel'?3:2):location.hash==='#parcel'?3:location.hash==='#ride'?2:-1)
if(repeat){let n=options.findIndex(x=>x[0]===repeat.option);if(n>=0)byId('trip').elements.choice.value=n;route()}
if(demo.role)byId('account').textContent=(demo[demo.role]||'G')[0].toUpperCase()

function stages(a){return a.i<2?['Confirmed','Checked in','Checked out']:['Order placed','Preparing','Out for delivery','Delivered']}
function statusOf(a){return a.cancelled?'Cancelled':stages(a)[a.stage||0]}
function escaped(value){const box=make('span',String(value));return box.innerHTML}
function bookingCard(a,n){
 return '<article><button onclick="track('+n+')"><div class=photo>'+art(a.i)+'</div><b>'+data[a.i][0]+'</b><p>'+escaped(a.town)+' · '+money(a.total)+'</p><strong class=state>'+statusOf(a)+'</strong><span class=manage>View details</span></button></article>'
}
function track(n){
 const a=activity[n],steps=stages(a),current=a.stage||0,next=steps[current+1]
 show('<div class=photo>'+art(a.i)+'</div><h2>'+data[a.i][0]+'</h2><p>'+escaped(a.town)+' · '+escaped(a.date)+'</p>'+
 (a.cancelled?'<b>Cancelled</b>':'<ol>'+steps.map((s,i)=>'<li class="'+(i<=current?'done':'')+'">'+s+'</li>').join('')+'</ol>')+
 '<p>'+escaped(a.summary||'').split('&lt;br&gt;').join('<br>')+'</p><b>Total · '+money(a.total)+'</b><p>Demo only · No payment taken</p>'+
 (!a.cancelled&&next?'<button class=cta id=advance>Simulate · '+next+'</button>'+(!current?'<button class=quiet id=cancel>Cancel '+(a.i<2?'stay':'order')+'</button>':''):'<button class=cta id=again>'+(a.i<2?'Book again':'Order again')+'</button>'))
 const update=()=>{sessionStorage.activity=JSON.stringify(activity);jdNotice(data[a.i][0]+' · '+statusOf(a),a.town+' · '+money(a.total));list();track(n)}
 if(byId('advance'))byId('advance').onclick=()=>{a.stage=current+1;update()}
 if(byId('cancel'))byId('cancel').onclick=()=>{
 show('<h2>Cancel '+data[a.i][0]+'?</h2><p>This will end your demo booking.</p><button class=cta id=keep>Keep booking</button><button class=quiet id=endBooking>Yes, cancel</button>')
 byId('keep').onclick=()=>track(n)
 byId('endBooking').onclick=()=>{a.cancelled=true;update()}
 }
 if(byId('again'))byId('again').onclick=()=>{modal.close();detail(a.i)}
}

