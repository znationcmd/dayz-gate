const { Client, GatewayIntentBits } = require("discord.js");
const db = require("./db");
const crypto=require("crypto");
const community=require("./community");
const discordTools=require("./discord-tools");

const dayzIntents=[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMessages,GatewayIntentBits.GuildMembers];if(process.env.DISCORD_MESSAGE_CONTENT==='true')dayzIntents.push(GatewayIntentBits.MessageContent);const client = new Client({ intents: dayzIntents });

require("./member-events").install(client);

client.once("ready", () => console.log(`Bot connecté : ${client.user.tag} | ${client.guilds.cache.size} serveur(s)`));
client.once('ready',async()=>{
 const key='killfeed-test:1588835228078702642:20270102';
 try{
  if(await db.prepare('SELECT value FROM app_settings WHERE key=?').get(key))return;
  const channel=await client.channels.fetch('1588835228078702642').catch(()=>null);
  if(!channel?.isTextBased()||!channel.send){console.warn('DAYZ GATE killfeed test: channel unavailable');return;}
  const message=await channel.send({embeds:[{title:'☠️ KILLFEED — TEST DAYZ GATE',color:0xd71935,description:'🧪 **TEST UNIQUEMENT** — notification fictive, aucune élimination réelle.\\nVictime : Survivant test\\nCause : simulation',footer:{text:'DAYZ GATE • Test automatique de publication'},timestamp:new Date().toISOString()}],allowedMentions:{parse:[]}});
  await db.prepare('INSERT INTO app_settings(key,value) VALUES(?,?)').run(key,message.id);
  console.log('DAYZ GATE killfeed test published channel='+channel.id+' message='+message.id);
 }catch(e){console.error('DAYZ GATE killfeed test failed:',e.code||e.message);}
});


async function handleInteraction(interaction) {
  if (!interaction.isChatInputCommand())return;
  if(interaction.commandName==='killfeed-test'){
    if(!interaction.guildId||!(interaction.guild?.ownerId===interaction.user.id||interaction.memberPermissions?.has(32n)||interaction.memberPermissions?.has(8n))){
      await interaction.reply({content:'❌ Permission Gérer le serveur requise.',ephemeral:true});return;
    }
    await interaction.deferReply({ephemeral:true});
    const id='1588835228078702642';
    const ch=await client.channels.fetch(id).catch(()=>null);
    if(!ch?.isTextBased()||ch.guildId!==interaction.guildId){
      await interaction.editReply('❌ Salon de test inaccessible ou situé sur un autre Discord.');return;
    }
    const embed={title:'☠️ KILLFEED — TEST DAYZ GATE',color:0xd71935,description:'🧪 **TEST UNIQUEMENT** — aucune élimination réelle.\\nVictime : Survivant test\\nCause : simulation\\nCarte : test',footer:{text:'DAYZ GATE • Notification de vérification'},timestamp:new Date().toISOString()};
    try{const msg=await ch.send({embeds:[embed],allowedMentions:{parse:[]}});await interaction.editReply('✅ Notification de test envoyée dans <#'+id+'> : '+msg.url);}
    catch(e){await interaction.editReply('❌ Publication impossible : '+(e.code||e.message));}
    return;
  }
  if(await require('./rewards').handle(interaction))return;
  if(await community.handle(interaction,client))return;
  if(await discordTools.handle(interaction,client))return;
  if(interaction.commandName==='dashboard'){
    await interaction.deferReply({ephemeral:true});
    const base=String(process.env.PUBLIC_BASE_URL||'https://dayz-gate-production.up.railway.app').replace(/\/$/,'');
    const allowed=interaction.guildId&&(interaction.guild?.ownerId===interaction.user.id||interaction.memberPermissions?.has(32n)||interaction.memberPermissions?.has(8n));
    let link=base;
    if(allowed){const token=crypto.randomBytes(32).toString('base64url');(await db.prepare('DELETE FROM discord_dashboard_links WHERE expires_at<?').run(Date.now()));(await db.prepare('INSERT INTO discord_dashboard_links VALUES(?,?,?,?,?)').run(crypto.createHash('sha256').update(token).digest('hex'),interaction.guildId,interaction.user.id,interaction.user.username,Date.now()+5*60000));link=base+'/#founder-login='+token}
    const embed={
      color:0xd71935,
      title:'DAYZ GATE — Ton compagnon DayZ',
      url:base,
      description:'Gère les demandes de whitelist de ta communauté depuis Discord et le Dashboard, sur **PC, Xbox et PlayStation**.',
      fields:[
        {name:'⚙️ Configuration',value:'[Ouvrir le Dashboard]('+base+')\nRôle whitelist Discord et connexion Nitrado par communauté.'},
        {name:'💎 Accès',value:'Application web et assistant IA gratuits.'},
        {name:'🧩 Fonctions disponibles',value:'📝 Demandes avec `/whitelist` • ✅ Validation ou refus • 🛡️ Rôle Discord • 📊 Statistiques • 📲 Guide d’installation • ✦ Aide IA'},
        {name:allowed?'🔐 Ton accès fondateur':'👑 Pour les fondateurs',value:allowed?'Clique sur **Ouvrir mon Dashboard** ci-dessous. Ton lien privé est valable **5 minutes**, à usage unique, et ouvre uniquement ta communauté.':'Le propriétaire du Discord ou un membre ayant **Gérer le serveur** utilise `/dashboard` pour obtenir son accès privé.'}
      ],
      footer:{text:'DayZ Gate • PC, téléphone et tablette'},
      timestamp:new Date().toISOString()
    };
    if(client.user)embed.thumbnail={url:client.user.displayAvatarURL({size:256})};
    return interaction.editReply({embeds:[embed],components:[{type:1,components:[{type:2,style:5,label:allowed?'Ouvrir mon Dashboard':'Ouvrir DayZ Gate',url:link},{type:2,style:5,label:'Installer l’application',url:base+'/?help=install'},{type:2,style:5,label:'Site web',url:base}]}]});
  }
  if(interaction.commandName!=='whitelist')return;
  if (!interaction.guildId) return interaction.reply({content:"❌ Cette commande doit être utilisée dans un serveur Discord.",ephemeral:true});

  const platform=interaction.options.getString("plateforme",true);
  const gameName=interaction.options.getString("identifiant",true).trim();
  const serverName=interaction.options.getString("serveur",true).trim();
  if(platform==="PC" && gameName.length!==44) return interaction.reply({content:"❌ Pour DayZ PC, indique ton UID DayZ de 44 caractères.",ephemeral:true});

  await interaction.deferReply({ephemeral:true});
  // Le Discord d'origine est inclus dans la clé logique afin d'isoler les communautés.
  const scopedServer=`${interaction.guildId}:${serverName}`;
  const existing=(await db.prepare(`SELECT id FROM whitelist_requests WHERE discord_user_id=? AND server_name=? AND status IN ('pending','approved')`).get(interaction.user.id,scopedServer));
  if(existing) return interaction.editReply({content:"❌ Tu as déjà une demande en attente ou approuvée pour ce serveur.",ephemeral:true});

  (await db.prepare(`INSERT INTO whitelist_requests (discord_user_id,discord_username,game_name,platform,server_name) VALUES (?,?,?,?,?)`)
    .run(interaction.user.id,interaction.user.tag,gameName,platform,scopedServer));

  await interaction.editReply({content:`✅ **Demande envoyée !**\n🎮 Plateforme : **${platform}**\n🪪 Identifiant : **${gameName}**\n🖥️ Serveur : **${serverName}**`,ephemeral:true});
}
client.on('interactionCreate', interaction => {
  handleInteraction(interaction).catch(async err => {
    console.error('Erreur commande Discord :', err.code || err.name);
    try {
      const content = '❌ Opération impossible, réessaie dans un instant.';
      if (interaction.deferred || interaction.replied) await interaction.editReply({content});
      else await interaction.reply({content, ephemeral:true});
    } catch (replyError) { console.error('Réponse Discord impossible :', replyError.code || replyError.name); }
  });
});

async function grantWhitelistRole(discordUserId, guildId) {
  const roleId=(await db.prepare("SELECT whitelist_role_id FROM guild_settings WHERE guild_id=?").get(guildId))?.whitelist_role_id||process.env.WHITELIST_ROLE_ID;
  if(!guildId||!roleId)return;
  const guild=await client.guilds.fetch(guildId); const member=await guild.members.fetch(discordUserId); await member.roles.add(roleId);
}
async function removeWhitelistRole(discordUserId, guildId) {
  const roleId=(await db.prepare("SELECT whitelist_role_id FROM guild_settings WHERE guild_id=?").get(guildId))?.whitelist_role_id||process.env.WHITELIST_ROLE_ID;
  if(!guildId||!roleId)return;
  const guild=await client.guilds.fetch(guildId); const member=await guild.members.fetch(discordUserId); await member.roles.remove(roleId);
}
module.exports={client,grantWhitelistRole,removeWhitelistRole};

