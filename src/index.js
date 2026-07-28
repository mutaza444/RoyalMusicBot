require("dotenv").config();

const fs = require("fs");
const path = require("path");

const {
    Client,
    GatewayIntentBits,
    ActivityType,
    Collection
} = require("discord.js");

const config = require("./config/config");
const createMusicPlayer = require("./music/player");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates
    ]
});

// إنشاء مجموعة لحفظ الأوامر
client.commands = new Collection();

// تحميل أوامر البوت
const commandsPath = path.join(__dirname, "commands");

const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);

    if (!command.name || typeof command.execute !== "function") {
        console.log(`⚠️ تم تجاهل الملف ${file} لأنه غير مكتمل.`);
        continue;
    }

    client.commands.set(command.name, command);
}

console.log(`✅ Loaded ${client.commands.size} command(s).`);

// استقبال رسائل الأوامر
client.on("messageCreate", async (message) => {
    try {
        if (message.author.bot || !message.guild) return;

        if (!message.content.startsWith(config.prefix)) return;

        const args = message.content
            .slice(config.prefix.length)
            .trim()
            .split(/\s+/);

        const commandName = args.shift()?.toLowerCase();

        if (!commandName) return;

        const command = client.commands.get(commandName);

        if (!command) return;

        await command.execute(message, args, client);
    } catch (error) {
        console.error("حدث خطأ أثناء تنفيذ الأمر:", error);

        await message
            .reply("صار خطأ أثناء تنفيذ الأمر.")
            .catch(() => {});
    }
});

// عند تشغيل البوت
client.once("ready", async () => {
    try {
        client.player = await createMusicPlayer(client);

        console.log("✅ Music player is ready.");
        console.log(`✅ ${config.botName} is online!`);

        client.user.setActivity("Royal Music | !help", {
            type: ActivityType.Listening
        });
    } catch (error) {
        console.error("❌ فشل تشغيل نظام الموسيقى:", error);
    }
});

// أخطاء اتصال Discord
client.on("error", (error) => {
    console.error("Discord Client Error:", error);
});

// أخطاء غير متوقعة
process.on("unhandledRejection", (error) => {
    console.error("Unhandled Promise Rejection:", error);
});

// التأكد من وجود التوكن
if (!process.env.DISCORD_TOKEN) {
    console.error("❌ لم يتم العثور على DISCORD_TOKEN داخل ملف .env");
    process.exit(1);
}

// تسجيل دخول البوت
client.login(process.env.DISCORD_TOKEN);