const parcelOptions = [['Envelope','Documents',70],['Small box','Up to 2 kg',110],['Large box','Up to 5 kg',180]];
const pickup = byId('from'), destination = byId('to'), hint = byId('hint');
let parcelMode, options;

function chooseService(parcel) {
  requestId = null;
  parcelMode = parcel;
  options = parcel ? parcelOptions : vehicles;
  byId('ride').setAttribute('aria-pressed', !parcel);
  byId('parcel').setAttribute('aria-pressed', parcel);
  byId('details').hidden = !parcel;
  byId('contents').disabled = !parcel;
  byId('contents').required = parcel;
  byId('heading').textContent = parcel ? 'Choose parcel size' : 'Choose a ride';
  byId('choices').replaceChildren();
  options.forEach(([name, description, price, drawing], i) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'choice';
    radio.value = i;
    radio.checked = i === 0;
    radio.onchange = updatePrice;
    label.append(radio);
    const wheels = ['Car','Jeep'].includes(name) ? '<circle cx="14" cy="26" r="5"/><circle cx="43" cy="26" r="5"/>' : '';
    if (drawing) label.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 56 35">' + drawing + wheels + '</svg>');
    const text = make('span', name);
    text.append(make('span', description));
    label.append(text, make('b', 'Rs. ' + price));
    byId('choices').append(label);
  });
  updatePrice();
}
function selection() {
  return options[byId('trip').elements.choice.value];
}
const stops = new Map(Object.entries(pricing.points).map(([name,coords]) => [name.toLowerCase(),coords]));
const km = byId('km');
let direct = null;
function point(text) {
  const pair = text.split(',').map(s => s.trim());
  if (pair.length === 2 && pair.every(v => /^-?\d+(?:\.\d+)?$/.test(v)) &&
      Math.abs(pair[0]) <= 90 && Math.abs(pair[1]) <= 180) return pair.map(Number);
  return stops.get(text.toLowerCase());
}
// Haversine, rounded to tenths of a kilometre. Keep in sync with local_server.py.
function distance(a,b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b[0]-a[0])*rad/2)**2 +
    Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((b[1]-a[1])*rad/2)**2;
  return h === 0 ? 0 : Math.max(1, Math.round(127420*Math.asin(Math.sqrt(Math.min(1,h)))));
}
function quote(name) {
  const [base,rate] = pricing[parcelMode ? 'Parcel' : 'Ride'][name];
  const units = direct ?? (!km.disabled && km.validity.valid ? Math.round(km.valueAsNumber*10) : 0);
  return {base,rate,units,price:base + Math.round(units*rate/10)};
}
function updatePrice() {
  const {base,rate,units,price} = quote(selection()[0]);
  byId('choices').querySelectorAll('b').forEach((el,i) => {
    const q = quote(options[i][0]);
    el.textContent = (units ? 'Rs. ' : 'From Rs. ') + q.price;
  });
  byId('distance').textContent = units ? (units/10).toFixed(1) + ' km \u00b7 ' +
    (direct ? 'Straight-line estimate' : 'Entered road distance') :
    (km.disabled ? 'Choose two different stops' : 'Enter the route distance');
  byId('breakdown').textContent = 'Demo fare \u00b7 Rs. ' + base + ' base + Rs. ' + rate + '/km' +
    (units ? ' = Rs. ' + price : '');
  byId('submit').disabled = !units;
  byId('submit').textContent = (parcelMode ? 'Review parcel' : 'Review ride') + (units ? ' \u00b7 Rs. ' + price : '');
}
let lastRoute;
function route() {
  const key = JSON.stringify([pickup.value.trim(),destination.value.trim()].sort());
  if (lastRoute !== key) km.value = '';
  lastRoute = key;

  const a = pickup.value.trim(), b = destination.value.trim();
  const valid = a && b && a.toLowerCase() !== b.toLowerCase();
  const start = point(a), end = point(b);
  direct = valid && start && end ? distance(start,end) : null;
  km.disabled = !valid || direct !== null;
  km.required = !km.disabled;
  byId('manual').hidden = km.disabled;
  updatePrice();
  pickup.setCustomValidity(a ? '' : 'Enter a pickup point');
  destination.setCustomValidity(valid ? '' : 'Enter a different destination');
  byId('map').hidden = !valid;
  const place = s => /^-?[0-9.]+, *-?[0-9.]+$/.test(s) ? s : s + ', Nepal';
  if (valid) byId('map').href = 'https://www.google.com/maps/dir/?' +
    new URLSearchParams({api:'1',origin:place(a),destination:place(b),travelmode:'driving'});
  hint.textContent = direct === 0 ? 'These coordinates match. Choose another stop.' :
    !km.disabled ? 'Custom stop. Check the distance in Google Maps and enter it here. Opening Maps shares both stops with Google.' :
    valid ? 'Opening Maps shares these stops with Google.' : 'Enter two different stops.';
}
byId('ride').onclick = () => chooseService(false);
byId('parcel').onclick = () => chooseService(true);
byId('swap').onclick = () => {
  requestId = null;
  [pickup.value, destination.value] = [destination.value, pickup.value];
  route();
};
byId('locate').onclick = () => {
  const fail = () => { hint.textContent = 'Location unavailable. Enter your pickup point manually.'; };
  if (!navigator.geolocation) return fail();
  hint.textContent = 'Finding your pickup point…';
  navigator.geolocation.getCurrentPosition(({coords}) => {
    requestId = null;
    pickup.value = coords.latitude.toFixed(5) + ', ' + coords.longitude.toFixed(5);
    route();
  }, fail, {timeout:10000});
};
pickup.oninput = destination.oninput = route;
km.oninput = updatePrice;
byId('contents').oninput = e => e.target.setCustomValidity(e.target.value.trim() ? '' : 'Describe the parcel');
let requestId;
byId('trip').addEventListener('input', () => { requestId = null; });
byId('trip').onsubmit = async event => {
  event.preventDefault();
  route();
  if (!event.target.reportValidity()) return;
  const [option] = selection();
  const {price,units} = quote(option);
  if (!units) return;
  const trip = {
    units, id:requestId ||= crypto.randomUUID(), user:demo.user || 'Guest',
    kind:parcelMode ? 'Parcel' : 'Ride', option, price, status:'Requested',
    from:pickup.value.trim(), to:destination.value.trim(),
    contents:parcelMode ? byId('contents').value.trim() : ''
  };
  if (!localDB && !(await reviewTrip(trip))) return;
  if (localDB) {
    byId('submit').disabled = true;
    try {
      await requestTrips('create',{trip,role:'user',name:trip.user});
    } catch {
      byId('submit').disabled = false;
      hint.textContent = 'Could not confirm the save. Check the server and try again.';
      return;
    }
  } else demo.trips.unshift(trip);
  demo.role = 'user';
  demo.user ||= 'Guest';
  jdNotice(trip.kind+' requested',trip.option+' · '+trip.from+' → '+trip.to);
  saveDemo();
  location.href = 'user.html';
};
const repeat = location.hash === '#repeat' && JSON.parse(sessionStorage.getItem('jdgo.route') || 'null');
sessionStorage.removeItem('jdgo.route');
chooseService(repeat ? repeat.kind === 'Parcel' : location.hash === '#parcel');
if (repeat) {
  pickup.value = repeat.from;
  destination.value = repeat.to;
  const index = options.findIndex(([name]) => name === repeat.option);
  if (index >= 0) byId('trip').elements.choice.value = index;
  route();
  history.replaceState(null,'',location.pathname);
  byId('trip').scrollIntoView({block:'start'});
}

function reviewTrip(trip){
 return new Promise(resolve=>{
 const dialog=byId('reviewTrip')
 const ok=make('button','Confirm demo '+trip.kind.toLowerCase()),edit=make('button','Edit details')
 ok.className='cta'
 edit.className='quiet'
 dialog.replaceChildren(make('h2','Review '+trip.kind.toLowerCase()),make('p',trip.option+' · '+trip.units/10+' km'),make('strong','Pickup'),make('p',trip.from),make('strong','Destination'),make('p',trip.to))
 if(trip.contents)dialog.append(make('p','Parcel · '+trip.contents))
 dialog.append(make('h3','Total · Rs '+trip.price),make('p','Simulated request. No driver will be dispatched or payment taken.'),ok,edit)
 dialog.returnValue=''
 dialog.onclose=()=>resolve(dialog.returnValue==='ok')
 ok.onclick=()=>dialog.close('ok')
 edit.onclick=()=>dialog.close()
 dialog.showModal()
 })
}

