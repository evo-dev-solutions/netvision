// English first, French on demand.
export type Lang = 'en' | 'fr';

const en = {
  'meta.title': 'NetVision — see how the Internet actually works',
  'meta.description':
    'Follow every packet of a page load: DNS, TCP, TLS and HTTP across routers, firewalls, proxies and load balancers, with latency, packet loss and a step-by-step mode.',
  skip: 'Skip to the network',
  'lang.label': 'Passer en français',
  'lang.title': 'Français',
  theme: 'Toggle light or dark theme',
  'nav.source': 'Source ↗',
  'url.label': 'Address',
  go: 'Load page',
  'ctl.play': 'Play',
  'ctl.pause': 'Pause',
  'ctl.prev': 'Previous packet',
  'ctl.next': 'Next packet',
  'ctl.restart': 'From the start',
  'ctl.speed': 'Speed',
  'opt.title': 'Network conditions',
  'opt.https': 'HTTPS (TLS)',
  'opt.dns': 'DNS already cached',
  'opt.proxy': 'Through a corporate proxy',
  'opt.fw': 'Firewall blocks plain HTTP (port 80)',
  'opt.loss': 'Wi-Fi packet loss',
  'opt.distance': 'Distance (latency ×)',
  'opt.lb': 'Load balancing',
  'opt.rr': 'Round robin',
  'opt.lc': 'Least connections',
  'opt.cutHint': 'Click a link on the map to cut or restore it.',
  'sc.title': 'Scenarios',
  'sc.cold': 'First visit',
  'sc.warm': 'Repeat visit',
  'sc.http': 'Plain HTTP',
  'sc.wifi': 'Lossy Wi-Fi',
  'sc.cut': 'Backbone cut',
  'sc.far': 'Far-away server',
  'sc.proxy': 'Corporate proxy',
  'step.of': 'Packet {n} of {total}',
  'step.none': 'Press Load page to send the first packet.',
  'step.lost': 'Lost on the Wi-Fi hop: the sender will time out and retransmit.',
  'step.blocked': 'Dropped by the firewall.',
  'step.attempt': 'attempt {n}',
  'insp.title': 'Packet inspector',
  'insp.path': 'Path',
  'insp.time': 'Starts at {t} ms, takes {d} ms',
  'wf.title': 'Waterfall',
  'wf.dns': 'DNS',
  'wf.proxy': 'Proxy',
  'wf.tcp': 'TCP',
  'wf.tls': 'TLS',
  'wf.http': 'Request & response',
  'wf.total': 'Page HTML received after {t} ms',
  'wf.failed': 'Page load failed after {t} ms',
  'res.blocked':
    'Connection blocked: the firewall drops packets to port 80. Browsers would wait, then show “connection timed out”. Use HTTPS.',
  'res.unreachable': 'Destination unreachable: there is no working path. Restore a link.',
  'res.ok': 'Served by {server}.',
  'phase.dns': 'DNS',
  'phase.proxy': 'Proxy',
  'phase.tcp': 'TCP',
  'phase.tls': 'TLS',
  'phase.http': 'HTTP',
  'k.dns-cache': 'The browser already knows {host} from a recent visit (DNS cache, TTL 300 s). No DNS packet needed.',
  'k.dns-query':
    'Your laptop asks the ISP’s resolver: “what is the IP address of {host}?” (UDP port 53). The home router rewrites the source address (NAT).',
  'k.dns-root': 'The resolver does not know yet. It starts at the top: it asks a root server.',
  'k.dns-root-ref': 'The root server does not know either, but refers the resolver to the servers responsible for .com.',
  'k.dns-tld': 'The resolver asks a .com top-level-domain server.',
  'k.dns-tld-ref': 'The .com server answers with the nameservers responsible for example.com.',
  'k.dns-auth': 'The resolver asks example.com’s authoritative nameserver.',
  'k.dns-auth-ans': 'Authoritative answer: {host} is {ip}. The resolver caches it for 300 seconds.',
  'k.dns-answer': 'The resolver returns {ip} to your laptop. DNS is done.',
  'k.tcp-syn':
    'TCP handshake 1/3: SYN to port {port}, “I’d like to open a connection”. It travels through every router on the shortest path.',
  'k.tcp-synack': 'TCP handshake 2/3: SYN-ACK, “OK, I’m listening”.',
  'k.tcp-ack': 'TCP handshake 3/3: ACK. The connection is open after one full round trip.',
  'k.tls-hello': 'TLS 1.3: ClientHello with the server name ({host}), supported ciphers and a key share.',
  'k.tls-server':
    'The server answers in one flight: its key share, its certificate for {host}, a signature proving it owns the key, and Finished. Your laptop checks the certificate chain.',
  'k.tls-finished': 'Client Finished. Both sides derived the same keys: from now on, everything is encrypted.',
  'k.http-req': 'The {scheme} request {path} leaves your laptop. With HTTPS, routers only see encrypted bytes.',
  'k.lb-forward':
    'The load balancer picks {server} ({algo}) and forwards the request on the private network, adding X-Forwarded-For.',
  'k.server-res': '{server} builds the page ({ms} ms of server time) and replies 200 OK.',
  'k.http-res': 'The load balancer sends the response back to your laptop. The browser can start rendering.',
  'k.proxy-connect':
    'Your laptop asks the proxy to open a tunnel: CONNECT {host}:443. The proxy cannot read the encrypted traffic inside.',
  'k.proxy-forward': 'Your laptop sends the plain HTTP request to the proxy, which can read and filter it.',
  'k.proxy-established': 'The proxy confirms: “200 Connection established”. TLS now runs end-to-end through the tunnel.',
  'node.client': 'Client',
  'node.router': 'Router',
  'node.switch': 'Switch / access point',
  'node.dns': 'DNS server',
  'node.firewall': 'Firewall',
  'node.proxy': 'Proxy',
  'node.lb': 'Load balancer',
  'node.server': 'Web server',
  'link.cut': 'Link cut',
  'toast.cut': 'Link {link} cut: routing recalculated',
  'toast.restored': 'Link {link} restored',
  'onboard.title': 'Welcome to NetVision',
  'onboard.text':
    'Type an address and press Load page. Then step through every packet: who sends it, where it goes, what’s inside, and how long it takes. Try the scenarios to break things.',
  'onboard.ok': 'Show me',
  'model.note': 'Educational model: latencies are realistic orders of magnitude, not live measurements.',
  'canvas.label': 'Network map',
};

type Key = keyof typeof en;

const fr: Record<Key, string> = {
  'meta.title': 'NetVision — voir comment Internet fonctionne vraiment',
  'meta.description':
    'Suis chaque paquet d’un chargement de page : DNS, TCP, TLS et HTTP à travers routeurs, pare-feu, proxys et répartiteurs, avec latence, pertes et un mode pas à pas.',
  skip: 'Aller au réseau',
  'lang.label': 'Switch to English',
  'lang.title': 'English',
  theme: 'Basculer thème clair ou sombre',
  'nav.source': 'Code ↗',
  'url.label': 'Adresse',
  go: 'Charger la page',
  'ctl.play': 'Lecture',
  'ctl.pause': 'Pause',
  'ctl.prev': 'Paquet précédent',
  'ctl.next': 'Paquet suivant',
  'ctl.restart': 'Depuis le début',
  'ctl.speed': 'Vitesse',
  'opt.title': 'Conditions réseau',
  'opt.https': 'HTTPS (TLS)',
  'opt.dns': 'DNS déjà en cache',
  'opt.proxy': 'Via un proxy d’entreprise',
  'opt.fw': 'Le pare-feu bloque le HTTP en clair (port 80)',
  'opt.loss': 'Pertes Wi-Fi',
  'opt.distance': 'Distance (latence ×)',
  'opt.lb': 'Répartition de charge',
  'opt.rr': 'Tourniquet',
  'opt.lc': 'Moins de connexions',
  'opt.cutHint': 'Clique un lien sur la carte pour le couper ou le rétablir.',
  'sc.title': 'Scénarios',
  'sc.cold': 'Première visite',
  'sc.warm': 'Visite répétée',
  'sc.http': 'HTTP en clair',
  'sc.wifi': 'Wi-Fi instable',
  'sc.cut': 'Coupure du backbone',
  'sc.far': 'Serveur lointain',
  'sc.proxy': 'Proxy d’entreprise',
  'step.of': 'Paquet {n} sur {total}',
  'step.none': 'Appuie sur Charger la page pour envoyer le premier paquet.',
  'step.lost': 'Perdu sur le saut Wi-Fi : l’émetteur va attendre puis retransmettre.',
  'step.blocked': 'Rejeté par le pare-feu.',
  'step.attempt': 'tentative {n}',
  'insp.title': 'Inspecteur de paquet',
  'insp.path': 'Chemin',
  'insp.time': 'Démarre à {t} ms, dure {d} ms',
  'wf.title': 'Cascade',
  'wf.dns': 'DNS',
  'wf.proxy': 'Proxy',
  'wf.tcp': 'TCP',
  'wf.tls': 'TLS',
  'wf.http': 'Requête et réponse',
  'wf.total': 'HTML de la page reçu après {t} ms',
  'wf.failed': 'Échec du chargement après {t} ms',
  'res.blocked':
    'Connexion bloquée : le pare-feu rejette les paquets vers le port 80. Le navigateur attendrait puis afficherait « délai dépassé ». Utilise HTTPS.',
  'res.unreachable': 'Destination injoignable : aucun chemin ne fonctionne. Rétablis un lien.',
  'res.ok': 'Servie par {server}.',
  'phase.dns': 'DNS',
  'phase.proxy': 'Proxy',
  'phase.tcp': 'TCP',
  'phase.tls': 'TLS',
  'phase.http': 'HTTP',
  'k.dns-cache': 'Le navigateur connaît déjà {host} grâce à une visite récente (cache DNS, TTL 300 s). Aucun paquet DNS.',
  'k.dns-query':
    'Ton ordinateur demande au résolveur du FAI : « quelle est l’adresse IP de {host} ? » (UDP port 53). La box réécrit l’adresse source (NAT).',
  'k.dns-root': 'Le résolveur ne sait pas encore. Il part du sommet : il interroge un serveur racine.',
  'k.dns-root-ref': 'Le serveur racine ne sait pas non plus, mais renvoie vers les serveurs responsables du .com.',
  'k.dns-tld': 'Le résolveur interroge un serveur de domaine de premier niveau .com.',
  'k.dns-tld-ref': 'Le serveur .com répond avec les serveurs de noms d’example.com.',
  'k.dns-auth': 'Le résolveur interroge le serveur de noms faisant autorité pour example.com.',
  'k.dns-auth-ans': 'Réponse faisant autorité : {host} est {ip}. Le résolveur la garde 300 secondes.',
  'k.dns-answer': 'Le résolveur renvoie {ip} à ton ordinateur. Le DNS est terminé.',
  'k.tcp-syn':
    'Poignée de main TCP 1/3 : SYN vers le port {port}, « j’aimerais ouvrir une connexion ». Il traverse chaque routeur du plus court chemin.',
  'k.tcp-synack': 'Poignée de main TCP 2/3 : SYN-ACK, « d’accord, j’écoute ».',
  'k.tcp-ack': 'Poignée de main TCP 3/3 : ACK. La connexion est ouverte après un aller-retour complet.',
  'k.tls-hello': 'TLS 1.3 : ClientHello avec le nom du serveur ({host}), les chiffrements acceptés et une part de clé.',
  'k.tls-server':
    'Le serveur répond d’un seul envoi : sa part de clé, son certificat pour {host}, une signature prouvant qu’il détient la clé, et Finished. Ton ordinateur vérifie la chaîne de certificats.',
  'k.tls-finished': 'Finished côté client. Les deux côtés ont dérivé les mêmes clés : désormais tout est chiffré.',
  'k.http-req': 'La requête {scheme} {path} quitte ton ordinateur. En HTTPS, les routeurs ne voient que des octets chiffrés.',
  'k.lb-forward': 'Le répartiteur choisit {server} ({algo}) et transmet la requête sur le réseau privé, avec X-Forwarded-For.',
  'k.server-res': '{server} construit la page ({ms} ms côté serveur) et répond 200 OK.',
  'k.http-res': 'Le répartiteur renvoie la réponse à ton ordinateur. Le navigateur peut commencer l’affichage.',
  'k.proxy-connect':
    'Ton ordinateur demande au proxy d’ouvrir un tunnel : CONNECT {host}:443. Le proxy ne peut pas lire le trafic chiffré.',
  'k.proxy-forward': 'Ton ordinateur envoie la requête HTTP en clair au proxy, qui peut la lire et la filtrer.',
  'k.proxy-established':
    'Le proxy confirme : « 200 Connection established ». TLS passe désormais de bout en bout dans le tunnel.',
  'node.client': 'Client',
  'node.router': 'Routeur',
  'node.switch': 'Commutateur / point d’accès',
  'node.dns': 'Serveur DNS',
  'node.firewall': 'Pare-feu',
  'node.proxy': 'Proxy',
  'node.lb': 'Répartiteur de charge',
  'node.server': 'Serveur web',
  'link.cut': 'Lien coupé',
  'toast.cut': 'Lien {link} coupé : routage recalculé',
  'toast.restored': 'Lien {link} rétabli',
  'onboard.title': 'Bienvenue dans NetVision',
  'onboard.text':
    'Tape une adresse et appuie sur Charger la page. Avance ensuite paquet par paquet : qui l’envoie, où il va, ce qu’il contient et combien de temps il met. Essaie les scénarios pour tout casser.',
  'onboard.ok': 'Montre-moi',
  'model.note': 'Modèle pédagogique : les latences sont des ordres de grandeur réalistes, pas des mesures en direct.',
  'canvas.label': 'Carte du réseau',
};

export const DICTS: Readonly<Record<Lang, Record<Key, string>>> = { en, fr };
export type I18nKey = Key;

let current: Lang = 'en';

export function getLang(): Lang {
  return current;
}

export function locale(): string {
  return current === 'fr' ? 'fr-FR' : 'en-US';
}

/** Reads ?lang=, then the saved choice; English otherwise. */
export function detectLang(search = typeof location === 'undefined' ? '' : location.search): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (q === 'en' || q === 'fr') return q;
  try {
    const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem('evo:lang');
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    /* storage disabled */
  }
  return 'en';
}

export function setLang(lang: Lang, persist = true): void {
  current = lang;
  if (persist) {
    try {
      localStorage.setItem('evo:lang', lang);
    } catch {
      /* preference not persisted */
    }
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = DICTS[current][key] ?? DICTS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/**
 * Translates static markup: data-i18n="key" sets textContent, data-i18n-html="key" sets trusted innerHTML
 * (dictionary strings only), data-i18n-attr="placeholder:key;aria-label:key" sets attributes.
 */
export function applyStatic(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset.i18nAttr ?? '').split(';')) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim() as Key));
    }
  });
}

export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString(locale(), { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
