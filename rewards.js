const { SlashCommandBuilder } = require('discord.js');
const db = require('./db');
const {randomUUID} = require('node:crypto');

const calendar = [
  'Bandage', 'Gourde', 'Boîte de haricots', 'Boussole', 'Pierre à aiguiser', 'Trousse de couture',
  'Lampe frontale', 'Pile 9 V', 'Trousse de réparation de cuir', 'Corde', 'Comprimés de purification',
  'Boîte de pêches', 'Hachette', 'Tétracycline', 'Mlock-91 (Glock19)', 'Lampe torche',
  'Couteau de chasse', 'Gants de travail', 'Marmite', 'Réchaud à gaz',
  'Sac étanche', 'Jumelles', 'SK 59/66 (SKS)', 'M4-A1'
];
const pass = [
  {xp:25, name:'Bandage'}, {xp:75, name:'Gourde'}, {xp:150, name:'Couteau de chasse'},
  {xp:225, name:'Mlock-91 (Glock19)'}, {xp:300, name:'SK 59/66 (SKS)'}, {xp:375, name:'Mosin 91/30'},
  {xp:475, name:'KA-M (AKM)'}, {xp:600, name:'DMR (M14)'}
];
const paris = new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris', year:'numeric', month:'numeric', day:'numeric'});
const status = 'En attente de connexion au système de dépôt.';
function dateParts(now) {
  return Object.fromEntries(paris.formatToParts(now).filter(part=>part.type!=='literal')
    .map(part=>[part.type,Number(part.value)]));
}
function commands() {
  const withServer = command => command.addStringOption(option => option.setName('serveur')
    .setDescription('Nom du serveur dans ta demande de whitelist PlayStation').setMaxLength(100).setRequired(true));
  return [
    withServer(new SlashCommandBuilder().setName('avent').setDescription('Ouvrir une case du calendrier DayZ Gate'))
      .addIntegerOption(option=>option.setName('jour').setDescription('Jour de décembre').setMinValue(1).setMaxValue(24).setRequired(true)),
    withServer(new SlashCommandBuilder().setName('pass').setDescription('Consulter ou retirer une récompense du pass DayZ Gate'))
      .addIntegerOption(option=>option.setName('palier').setDescription('Palier à retirer').setMinValue(1).setMaxValue(pass.length))
  ];
}

async function handle(interaction, now = new Date()) {
  if (!['avent','pass'].includes(interaction.commandName)) return false;
  await interaction.deferReply({ephemeral:true});
  if (!interaction.guildId) {
    await interaction.editReply('Utilise cette commande dans le Discord de ton serveur DayZ.');
    return true;
  }
  const serverName = interaction.options.getString('serveur',true).trim();
  const identity = await db.prepare(`SELECT game_name FROM whitelist_requests
    WHERE discord_user_id=? AND server_name=? AND platform='PlayStation' AND status='approved'
    ORDER BY id DESC LIMIT 1`).get(interaction.user.id,interaction.guildId+':'+serverName);
  if (!identity) {
    await interaction.editReply('Un PSN approuvé via /whitelist est requis pour ce serveur.');
    return true;
  }
  const {year,month,day} = dateParts(now);
  const number = interaction.options.getInteger(interaction.commandName==='avent'?'jour':'palier');
  const scope = [interaction.guildId,interaction.user.id,year];
  const count = await db.prepare(`SELECT COUNT(*) c FROM dayz_reward_claims
    WHERE guild_id=? AND user_id=? AND season_year=? AND source='avent'`).get(...scope);
  const xp = Number(count.c) * 25;
  if (interaction.commandName==='pass' && number===null) {
    await interaction.editReply(`**Pass DayZ Gate • ${xp} XP**\n`+
      pass.map((tier,index)=>`Palier ${index+1} · ${tier.xp} XP · ${tier.name}`).join('\n'));
    return true;
  }
  const fromAdvent = interaction.commandName==='avent';
  const gift = fromAdvent ? calendar[number-1] : pass[number-1]?.name;
  if (!gift || (fromAdvent ? month!==12 || day<number : xp < pass[number-1].xp)) {
    await interaction.editReply(fromAdvent?'Cette case est fermée.':'Ce palier est encore verrouillé.');
    return true;
  }
  const orderId = randomUUID();
  const result = await db.prepare(`INSERT INTO dayz_reward_claims
    (guild_id,user_id,season_year,source,slot,server_name,game_name,reward,order_id)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(guild_id,user_id,season_year,source,slot) DO NOTHING`)
    .run(...scope,interaction.commandName,number,serverName,identity.game_name,gift,orderId);
  await interaction.editReply(result.changes
    ? `**${gift}** réservé pour ton PSN sur **${serverName}**. ${status} Référence : ${orderId}`
    : 'Tu as déjà réclamé cette récompense.');
  return true;
}
module.exports = { calendar, pass, commands, handle };
