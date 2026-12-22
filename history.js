const role = document.querySelector('main').dataset.role;
let kind = '';
function render() {
  const query = byId('search').value.trim().toLowerCase();
  const items = demo.trips.filter(trip =>
    ['Completed','Cancelled'].includes(trip.status) &&
    (localDB || trip[role] === demo[role]) &&
    (!kind || trip.kind === kind) &&
    (trip.from + ' ' + trip.to).toLowerCase().includes(query));
  const completed = items.filter(t => t.status === 'Completed');
  const rides = completed.filter(t => t.kind === 'Ride').length;
  byId('rides').textContent = rides;
  byId('parcels').textContent = completed.length - rides;
  byId('total').textContent = 'Rs. ' + completed.reduce((sum,t) => sum + t.price,0).toLocaleString();
  showTrips(items, query || kind ? 'No matching trips.' : 'No past trips yet.', () => null);
}
if (requireRole(role)) {
  byId('owner').textContent = demo[role];
  byId('source').textContent = localDB ? 'Saved on this laptop · Times shown in your local time zone.' : 'Preview only · History lasts for this tab.';
  document.querySelector('.tabs').onclick = e => {
    if (!e.target.matches('button')) return;
    kind = e.target.dataset.kind;
    for (const button of document.querySelectorAll('.tabs button')) button.setAttribute('aria-pressed',button === e.target);
    render();
  };
  byId('search').oninput = render;
  loadTrips(true);
}
