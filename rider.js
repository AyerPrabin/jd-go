const availability = byId('availability');
function render() {
  availability.textContent = demo.online ? 'Go offline' : 'Go online';
  availability.setAttribute('aria-pressed', demo.online);
  const trips = demo.trips.filter(t => ((localDB || t.rider === demo.rider) && ['Accepted','In progress'].includes(t.status)) ||
    (demo.online && t.status === 'Requested'));
  const busy = trips.some(t => t.status !== 'Requested');
  showTrips(trips, demo.online ? 'Online. No open requests yet.' : 'Go online to see requests.',
    t => {
      if (t.status === 'Accepted') return {label:t.kind === 'Parcel' ? 'Pick up parcel' : 'Start ride',status:'In progress'};
      if (t.status === 'In progress') return {label:t.kind === 'Parcel' ? 'Mark delivered' : 'Complete ride',status:'Completed'};
      return busy ? null : {label:'Accept request',status:'Accepted'};
    });
}
availability.onclick = () => {
  if (!demo.profile) {
    byId('message').textContent = 'Save your rider profile before going online.';
    byId('name').focus();
    return;
  }
  demo.online = !demo.online;
  saveDemo();
  loadTrips();
};
byId('profile').onsubmit = event => {
  event.preventDefault();
  const name = byId('name').value.trim();
  if (!name) {
    byId('message').textContent = 'Enter a demo name.';
    return;
  }
  if (name !== demo.rider) {
    byId('message').textContent = 'Use Account to switch rider names.';
    return;
  }
  demo.rider = name;
  demo.profile = {vehicle:byId('vehicle').value,area:byId('area').value};
  saveDemo();
  byId('message').textContent = 'Profile saved in this tab.';
  loadTrips();
};
if (requireRole('rider')) {
  byId('name').value = demo.rider;
  byId('name').readOnly = true;
  if (demo.profile) {
    byId('vehicle').value = demo.profile.vehicle;
    byId('area').value = demo.profile.area;
  }
  loadTrips();
}
