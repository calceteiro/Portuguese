// Прощальный service worker: курс переехал на https://pt.simexio.com/.
// У тех, кто уже открывал курс здесь, стоит старый воркер, который отдаёт
// кэш и не пустил бы к заглушке. Этот, под тем же адресом, встаёт сразу,
// стирает все кэши, снимает регистрацию и перезагружает открытые вкладки.
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(event){
  event.waitUntil((async function(){
    var keys = await caches.keys();
    await Promise.all(keys.map(function(k){ return caches.delete(k); }));
    await self.registration.unregister();
    var clients = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    clients.forEach(function(c){ try{ c.navigate(c.url); }catch(e){} });
  })());
});
// Запросы не перехватываем: всё идёт в сеть.
