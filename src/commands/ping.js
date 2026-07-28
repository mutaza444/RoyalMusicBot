module.exports = {
    name: "ping",
    description: "فحص حالة البوت",

    async execute(message) {
        await message.reply("🏓 Pong! البوت يعمل بشكل ممتاز.");
    }
};