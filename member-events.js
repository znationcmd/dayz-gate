'use strict';
const { GatewayIntentBits, EmbedBuilder } = require('discord.js');

// Official DayZ Gate banner. Not exposed as a guild setting or dashboard field.
// Deploy the supplied original image at public/dayz-gate-official.jpg.
const BANNER_PATH = '/dayz-gate-official.jpg';
function bannerUrl() {
  const base = String(process.env.PUBLIC_BASE_URL || 'https://dayz-gate-production.up.railway.app').replace(/\/$/, '');
  return process.env.DAYZ_GATE_OFFICIAL_BANNER_URL || '';
}
function channelsFor(guildId) {
  // JSON object keyed by guild ID: { "guildId": {"welcome":"channelId","leave":"channelId","logs":"channelId"} }
  try {
    const all = JSON.parse(process.env.DAYZ_GATE_EVENT_CHANNELS || '{}');
    const config = all[guildId] || {};
    return { welcome: config.welcome, leave: config.leave, logs: config.logs };
  } catch (error) {
    console.error('DAYZ_GATE_EVENT_CHANNELS invalide:', error.message);
    return {};
  }
}
async function send(guild, channelId, embed) {
  if (!/^\d{15,22}$/.test(String(channelId || ''))) return;
  const channel = await guild.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isTextBased() || !channel.send) return;
  await channel.send({ embeds: [embed] });
}
function eventEmbed(title, description, color) {
  const embed = new EmbedBuilder().setColor(color).setTitle(title).setDescription(description)
    .setFooter({ text: 'DAYZ GATE • Journal officiel' }).setTimestamp();
  if (bannerUrl()) embed.setImage(bannerUrl());
  return embed;
}
function install(client) {
  client.on('guildMemberAdd', member => {
    const cfg = channelsFor(member.guild.id);
    const msg = eventEmbed('🟢 Bienvenue sur le serveur', `Bienvenue <@${member.id}> !`, 0x32b36b);
    send(member.guild, cfg.welcome, msg).catch(err => console.error('DayZ Gate bienvenue:', err.message));
    send(member.guild, cfg.logs, eventEmbed('📋 Arrivée Discord', `Membre : <@${member.id}> (ID : ${member.id})`, 0x32b36b))
      .catch(err => console.error('DayZ Gate log arrivée:', err.message));
  });
  client.on('guildMemberRemove', member => {
    const cfg = channelsFor(member.guild.id);
    const msg = eventEmbed('🔴 Départ du serveur', `<@${member.id}> a quitté le serveur.`, 0xd71935);
    send(member.guild, cfg.leave, msg).catch(err => console.error('DayZ Gate départ:', err.message));
    send(member.guild, cfg.logs, eventEmbed('📋 Départ Discord', `Membre : <@${member.id}> (ID : ${member.id})`, 0xd71935))
      .catch(err => console.error('DayZ Gate log départ:', err.message));
  });
}
module.exports = { install, bannerUrl, channelsFor, BANNER_PATH };
