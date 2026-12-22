function render() {
  byId('welcome').textContent = 'My trips, ' + demo.user;
  const trips = demo.trips.filter(t => !['Completed','Cancelled'].includes(t.status) &&
    (localDB || !t.user || t.user === demo.user));
  showTrips(trips, 'No active rides or parcels. Start a new request.',
    t => t.status === 'Requested' ? {label:'Cancel request',status:'Cancelled'} : null);
}
if (requireRole('user')) loadTrips();
