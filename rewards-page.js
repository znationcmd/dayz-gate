const { calendar, pass } = require('./rewards');

const css = `
:root{color-scheme:dark;font:16px/1.5 system-ui;background:#150d12;color:#fff4e6}
body{margin:0}main{max-width:66rem;margin:auto;padding:1.2rem}
a{color:#ffd39e}header{padding:2rem 0}h1{font-size:clamp(2rem,7vw,4rem);line-height:1;margin:.6rem 0}
nav{display:flex;flex-wrap:wrap;gap:1rem}.panel{margin:1rem 0;padding:1.2rem;border:1px solid #884654;border-radius:1rem;background:#25131b}
ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));gap:.6rem;list-style:none;padding:0}
li{padding:.8rem;border:1px solid #6f414e;border-radius:.65rem;background:#3a1c29}
li.closed{background:#21191e;color:#bba9ac}li b{display:block;color:#ffcc8f}code{color:#ffdcad}p{max-width:64ch}
`;

module.exports = function rewardsPage(now = new Date()) {
  const values = Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{
    timeZone:'Europe/Paris', month:'numeric', day:'numeric'
  }).formatToParts(now).map(part=>[part.type,Number(part.value)]));
  const open = values.month===12 ? values.day : 0;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Récompenses · DayZ Gate</title><style>${css}</style></head>
<body><main><header><a href="/">DayZ Gate</a><h1>Récompenses des survivants</h1>
<p>Lie ton PSN à ton serveur avec <code>/whitelist</code> dans Discord. Après validation, tu peux réserver les récompenses ci-dessous depuis le même Discord.</p>
<nav><a href="#avent">Calendrier de l’Avent</a><a href="#pass">Pass de combat</a></nav></header>
<section class="panel" id="avent"><h2>Calendrier de l’Avent</h2><p>Une case par jour du 1er au 24 décembre, à l’heure de Paris. Utilise <code>/avent serveur:… jour:…</code>. Une case récupérée donne 25 XP.</p>
<ol>${calendar.map((gift,index)=>`<li${index<open?'':' class="closed"'}><b>${index+1} décembre</b>${index<open?gift:'Case fermée'}</li>`).join('')}</ol></section>
<section class="panel" id="pass"><h2>Pass de combat DayZ Gate</h2><p>Utilise <code>/pass serveur:…</code> pour voir ta progression et ajoute <code>palier:…</code> pour réserver le lot débloqué.</p>
<ol>${pass.map((tier,index)=>`<li><b>Palier ${index+1} · ${tier.xp} XP</b>${tier.name}</li>`).join('')}</ol></section>
<p>Les réservations sont enregistrées. La livraison sur le serveur DayZ est en attente de raccordement au point de dépôt.</p></main></body></html>`;
};
