// ================================
// BOT FILA 2V2 (Fila por Valor) - ARQUIVO ÚNICO
// ================================

const { Client, GatewayIntentBits, Partials, PermissionsBitField, ChannelType } = require("discord.js");

const CONFIG = {
  TOKEN: process.env.BOT_TOKEN, // ⚠️ Use .env para segurança
  GUILD_ID: "1465682227244433613",

  CARGO_MEMBRO_ID: "1465730484540539083",
  CARGO_STAFF_ID: "1465733249761280050",
  CARGO_DONO_ID: "1465732588554555528",

  CANAL_FILA_ID: "1465724594148212767",
  CANAL_LOG_PARTIDAS_ID: "1465736599399698442",
  CANAL_LOG_APOSTAS_ID: "1465736209224437953",
  CANAL_RANKING_ID: "1465735972489658572",

  CATEGORIA_PARTIDAS_ID: "1465682227949207752",
  PREFIX: "."
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

let filas = {};
let pixKey = "";
let partidas = {};

function isStaff(member) {
  return member.roles.cache.has(CONFIG.CARGO_STAFF_ID) ||
         member.roles.cache.has(CONFIG.CARGO_DONO_ID);
}

function hasCargoMembro(member) {
  return member.roles.cache.has(CONFIG.CARGO_MEMBRO_ID);
}

client.on("ready", () => {
  console.log(`🔥 Bot ligado como ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(CONFIG.PREFIX)) return;

  const args = message.content.slice(CONFIG.PREFIX.length).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();

  // ===== ENTRAR NA FILA =====
  if (cmd === "entrar") {
    if (message.channel.id !== CONFIG.CANAL_FILA_ID) return;
    if (!hasCargoMembro(message.member)) return message.reply("❌ Você precisa do cargo **Membro**.");

    const valor = parseInt(args[0]);
    if (!valor || valor < 1 || valor > 30) {
      return message.reply("Use: `.entrar 1` até `.entrar 30`");
    }

    if (!filas[valor]) filas[valor] = [];
    if (filas[valor].some(u => u.id === message.author.id)) {
      return message.reply("Você já está nessa fila.");
    }

    filas[valor].push(message.author);
    message.channel.send(`🎮 ${message.author} entrou na fila de R$${valor}`);

    // Quando a fila atingir 2 jogadores
    if (filas[valor].length === 2) {
      const j1 = filas[valor][0];
      const j2 = filas[valor][1];
      filas[valor] = []; // limpa a fila

      // Cria canal privado
      const canal = await message.guild.channels.create({
        name: `partida-${j1.username}-vs-${j2.username}-R${valor}`,
        type: ChannelType.GuildText,
        parent: CONFIG.CATEGORIA_PARTIDAS_ID,
        permissionOverwrites: [
          { id: message.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
          { id: j1.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
          { id: j2.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
          { id: CONFIG.CARGO_STAFF_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
          { id: CONFIG.CARGO_DONO_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
        ]
      });

      partidas[canal.id] = { j1, j2, valor };

      canal.send(
        `🔥 **PARTIDA CRIADA**\n\n` +
        `💰 Valor: R$${valor}\n` +
        `📌 Enviem o comprovante do PIX aqui\n` +
        `📌 Use \`.pix\` para ver a chave\n` +
        `📌 Staff usa: \`.setsala ID SENHA\``
      );
    }
  }

  // ===== PIX =====
  if (cmd === "setpix") {
    if (!isStaff(message.member)) return message.reply("Somente Staff ou Dono.");
    pixKey = args.join(" ");
    if (!pixKey) return message.reply("Informe a chave PIX.");
    message.reply("✅ PIX configurado com sucesso.");
  }

  if (cmd === "pix") {
    if (!pixKey) return message.reply("❌ PIX ainda não configurado.");
    message.channel.send(`💰 **PIX:** ${pixKey}`);
  }

  // ===== SALA =====
  if (cmd === "setsala") {
    if (!isStaff(message.member)) return message.reply("Somente Staff ou Dono.");
    const salaId = args[0];
    const senha = args[1];
    if (!salaId || !senha) return message.reply("Use: `.setsala ID SENHA`");

    message.channel.send(
      `🎮 **Sala criada**\n` +
      `🆔 ID: ${salaId}\n` +
      `🔑 Senha: ${senha}`
    );
  }

  // ===== FINALIZAR =====
  if (cmd === "finalizar") {
    if (!isStaff(message.member)) return message.reply("Somente Staff ou Dono.");

    const partida = partidas[message.channel.id];
    if (!partida) return;

    const log = client.channels.cache.get(CONFIG.CANAL_LOG_PARTIDAS_ID);
    if (log) {
      log.send(
        `📊 PARTIDA FINALIZADA\n` +
        `Jogadores: ${partida.j1} vs ${partida.j2}\n` +
        `Valor: R$${partida.valor}\n` +
        `Canal: ${message.channel.name}`
      );
    }

    delete partidas[message.channel.id];

    message.channel.send("🏁 Partida encerrada. Canal será apagado em 10 segundos.");
    setTimeout(() => message.channel.delete(), 10000);
  }
});

client.login(CONFIG.TOKEN);
