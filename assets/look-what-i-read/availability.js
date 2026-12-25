// Preview pages and failed availability checks always leave checkout closed.
(async () => {
  if (location.origin !== 'https://onelittleteacher.com') return;
  const pack = 'little-artists-look-what-i-read';
  const endpoint = 'https://ctmqvbsjliinlddfolti.supabase.co/functions/v1/olt-store';
  try {
    const response = await fetch(endpoint + '?game=' + pack, {
      cache: 'no-store', credentials: 'omit', redirect: 'error'
    });
    if (!response.ok) return;
    const offer = await response.json();
    if (offer.game !== pack || offer.ready !== true || offer.cents !== 499) return;
    const buy = document.getElementById('buy');
    buy.href = '/get/' + pack;
    buy.hidden = false;
    document.getElementById('status').hidden = true;
  } catch {
    // Keep the printable sample available on its own.
  }
})();
