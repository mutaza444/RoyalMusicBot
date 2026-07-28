const { PermissionFlagsBits } = require("discord.js");

module.exports = {
    name: "play",
    description: "تشغيل أغنية أو إضافتها إلى قائمة التشغيل",

    async execute(message, args, client) {
        const voiceChannel = message.member?.voice?.channel;

        if (!voiceChannel) {
            return message.reply(
                "لازم تدخل روم صوتي أولًا حتى أقدر أشغل الأغنية."
            );
        }

        const query = args.join(" ").trim();

        if (!query) {
            return message.reply(
                "اكتب اسم الأغنية أو رابطها بعد الأمر."
            );
        }

        if (!client.player) {
            return message.reply(
                "نظام الموسيقى لم يجهز بعد، حاول مرة ثانية."
            );
        }

        const botMember = message.guild.members.me;

        if (!botMember) {
            return message.reply(
                "تعذر العثور على حساب البوت داخل السيرفر."
            );
        }

        const voicePermissions =
            voiceChannel.permissionsFor(botMember);

        if (
            !voicePermissions?.has(
                PermissionFlagsBits.Connect
            )
        ) {
            return message.reply(
                "ما عندي صلاحية الدخول إلى هذا الروم الصوتي."
            );
        }

        if (
            !voicePermissions.has(
                PermissionFlagsBits.Speak
            )
        ) {
            return message.reply(
                "ما عندي صلاحية التحدث داخل هذا الروم الصوتي."
            );
        }

        /*
         * حذف رسالة المستخدم:
         * !play اسم الأغنية
         *
         * يحتاج البوت صلاحية Manage Messages.
         */
        await message.delete().catch(() => {});

        try {
            await client.player.play(
                voiceChannel,
                query,
                {
                    requestedBy: message.author,

                    nodeOptions: {
                        metadata: {
                            channel: message.channel,
                            requestedBy: message.author,
                            textChannelId: message.channel.id,
                            guildId: message.guild.id
                        },

                        volume: 80,
                        leaveOnEmpty: true,
                        leaveOnEmptyCooldown: 300000,
                        leaveOnEnd: true,
                        leaveOnEndCooldown: 300000,
                        pauseOnEmpty: true,
                        selfDeaf: true
                    }
                }
            );
        } catch (error) {
            console.error("Play Command Error:", error);

            const errorMessage =
                await message.channel.send(
                    "ما قدرت أشغل أو ألاقي الأغنية."
                ).catch(() => null);

            if (errorMessage) {
                setTimeout(() => {
                    errorMessage.delete().catch(() => {});
                }, 5000);
            }
        }
    }
};