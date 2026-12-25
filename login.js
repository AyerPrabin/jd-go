let role;
function selectRole(value) {
  role = value;
  for (const id of ['user','rider']) byId(id).setAttribute('aria-pressed', role === id);
  byId('nickname').value = demo[role];
  byId('nickname').setCustomValidity('');
  document.querySelector('.primary').textContent = 'Continue as ' + role;
}
byId('user').onclick = () => selectRole('user');
byId('rider').onclick = () => selectRole('rider');
byId('nickname').oninput = event => event.target.setCustomValidity('');
byId('login').onsubmit = event => {
  event.preventDefault();
  const name = byId('nickname').value.trim();
  if (!name) {
    byId('nickname').setCustomValidity('Enter a demo name');
    return byId('nickname').reportValidity();
  }
  if (role === 'rider' && demo.rider !== name) {
    demo.online = false;
    demo.profile = null;
  }
  demo[role] = name;
  demo.role = role;
  saveDemo();
  const params = new URLSearchParams(location.search);
  const historyRequested = params.get('history') === '1' && params.get('role') === role;
  location.href = role + (historyRequested ? '-history.html' : '.html');
};
byId('reset').hidden = !demo.role;
byId('reset').onclick = () => {
  if (!confirm(localDB ? 'Sign out? Laptop trip history will be kept.' : 'Clear this tab and its demo history?')) return;
  for (const key of [storageKey,'jdInbox','activity','area','jdgo.route','jdgoDemoRole','jdgoDemoActivity','jdgoDemoCart']) sessionStorage.removeItem(key);
  location.replace('index.html');
};
selectRole(new URLSearchParams(location.search).get('role') === 'rider' ? 'rider' : 'user');

