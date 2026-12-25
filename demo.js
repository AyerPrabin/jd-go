'use strict';
const byId = id => document.getElementById(id);
const storageKey = 'jdgo.transport.v1';
const localDB = !!document.querySelector('meta[name=jdgo-store]');
const demo = JSON.parse(sessionStorage.getItem(storageKey) || 'null') ||
  {role:'', user:'', rider:'', profile:null, online:false, trips:[]};

function saveDemo() {
  sessionStorage.setItem(storageKey, JSON.stringify(localDB ? {...demo,trips:[]} : demo));
}
function requireRole(role) {
  if (demo.role === role) return true;
  location.replace('login.html?role=' + role + (document.querySelector('main[data-role]') ? '&history=1' : ''));
  return false;
}
if (demo.role) {
  byId('account').textContent = 'Account';
  byId('account').href = 'login.html?role=' + demo.role;
}
function make(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
if (localDB) {
  document.querySelector('footer').textContent = 'Laptop demo \u00b7 Trips saved in SQLite by demo name. Anyone using that name here can view them. No dispatch or payments.';
  if (byId('reset')) byId('reset').textContent = 'Sign out';
  if (byId('hint')) {
    const note = make('p', 'Trips are saved on this laptop under ' + (demo.user || 'Guest') + '. Use sample locations.');
    byId('hint').after(note);
  }
}
async function requestTrips(action, extra = {}) {
  const response = await fetch('/api/trips', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,role:demo.role,name:demo[demo.role],online:demo.online,...extra})
  });
  if (!response.ok) throw new Error('Trip request failed');
  return response.json();
}
let refreshNumber = 0;
const refresh = byId('refresh');
if (refresh) refresh.onclick = () => loadTrips();
async function loadTrips(history = false) {
  const sequence = ++refreshNumber;
  if (refresh) {
    refresh.disabled = true;
    byId('checked').textContent = 'Checking?';
  }
  if (localDB) {
    try {
      const trips = await requestTrips(history ? 'history' : 'active');
      if (sequence !== refreshNumber) return;
      demo.trips = trips;
    } catch {
      if (sequence !== refreshNumber) return;
      if (refresh) {
        refresh.disabled = false;
        byId('checked').textContent = 'Update failed';
      }
      byId('list').textContent = 'Cannot load local trips. Check the JD Go server and reload.';
      return;
    }
  }
  if (refresh) {
    refresh.disabled = false;
    byId('checked').textContent = 'Updated ' + new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
  }
  render();
}
function showTrips(items, empty, action) {
  const list = byId('list');
  list.replaceChildren();
  if (!items.length) list.append(make('p', empty));
  for (const trip of items) {
    const article = document.createElement('article');
    article.append(make('small', trip.status), make('h3', trip.from + ' → ' + trip.to),
      make('p', [trip.kind, trip.option, trip.contents, 'Rs. ' + trip.price].filter(Boolean).join(' · ')));
    if (trip.stamp) {
      const time = make('time', new Date(trip.stamp.replace(' ', 'T') + 'Z').toLocaleString());
      article.append(time);
    }
    const next = action(trip);
    if (next) {
      const button = make('button', next.label);
      button.className = 'secondary';
      button.onclick = async () => {
        if (localDB) {
          button.disabled = true;
          try {
            await requestTrips('change', {id:trip.id,status:next.status});
          } catch {
            alert('Request could not be updated. Refreshing the latest status.');
          }
          return loadTrips();
        }
        trip.stamp = new Date().toISOString().slice(0,19);
        if (next.status === 'Accepted') trip.rider = demo.rider;
        trip.status = next.status;
        jdNotice(trip.kind+' · '+trip.status,trip.option+' · '+trip.from+' → '+trip.to);
        saveDemo();
        render();
      };
      article.append(button);
    }
    if (document.querySelector('main[data-role]')) {
      const tools = document.createElement('div');
      tools.className = 'tripTools';
      if (demo.role === 'user') {
        const repeat = make('button','Use this route');
        repeat.onclick = () => {
          sessionStorage.setItem('jdgo.route', JSON.stringify({
            from:trip.from, to:trip.to, kind:trip.kind, option:trip.option
          }));
          location.href = 'index.html#repeat';
        };
        tools.append(repeat);
      }
      const print = make('button','Print summary');
      print.onclick = () => {
        article.classList.add('printing');
        try { window.print(); } finally { article.classList.remove('printing'); }
      };
      tools.append(print);
      article.append(tools);
    }
    list.append(article);
  }
}
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

const inbox=JSON.parse(sessionStorage.jdInbox||'[]')
const bell=make('button',''),drawer=make('dialog','')
bell.id='jdBell'
bell.type='button'
bell.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 10a7 7 0 0 1 14 0c0 4 2 5 2 7H3c0-2 2-3 2-7ZM9 20q3 4 6 0"/></svg>'
drawer.id='jdInbox'
drawer.setAttribute('aria-label','Notifications')
document.body.append(drawer)
byId('account')?.before(bell)
function jdBadge(){
 const count=inbox.filter(n=>!n.read).length
 bell.setAttribute('aria-label','Notifications, '+count+' unread')
 bell.dataset.count=count>9?'9+':count||''
 sessionStorage.jdInbox=JSON.stringify(inbox)
}
function jdNotice(title,body){
 inbox.unshift({title,body,when:Date.now(),read:false})
 inbox.splice(40)
 jdBadge()
 if(drawer.open)openInbox()
}
function openInbox(){
 const close=make('button','×'),mark=make('button','Mark all as read')
 close.setAttribute('aria-label','Close notifications')
 close.onclick=()=>drawer.close()
 mark.onclick=()=>{inbox.forEach(n=>n.read=true);jdBadge();openInbox()}
 drawer.replaceChildren(close,make('h2','Notifications'))
 if(!inbox.length)drawer.append(make('p','Booking confirmations and trip updates will appear here.'))
 if(inbox.some(n=>!n.read))drawer.append(mark)
 for(const n of inbox){
   const link=make('a','')
   link.href='index.html#activity'
   link.onclick=()=>{n.read=true;jdBadge();drawer.close();if(typeof home==='function')home(2)}
   link.className=n.read?'':'fresh'
   link.append(make('strong',n.title),make('span',n.body),make('time',new Date(n.when).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})))
   drawer.append(link)
 }
 if(!drawer.open)drawer.showModal()
}
bell.onclick=openInbox
jdBadge()

