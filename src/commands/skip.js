module.exports = {
    name: "skip",
    description: "تخطي الأغنية الحالية",

    async execute(message, args, client) {
        const memberVoiceChannel = message.member?.voice?.channel;

        if (!memberVoiceChannel) {
            return message.reply(
                "لازم تكون داخل روم صوتي حتى تستخدم أمر التخطي."
            );
        }

        if (!client.player) {
            return message.reply(
                "نظام الموسيقى غير جاهز حاليًا."
            );
        }

        const queue = client.player.nodes.get(message.guild.id);

        if (!queue || !queue.isPlaying()) {
            return message.reply(
                "ما في أغنية شغالة حاليًا حتى أتخطاها."
            );
        }

        const botVoiceChannel = message.guild.members.me?.voice?.channel;

        if (
            botVoiceChannel &&
            botVoiceChannel.id !== memberVoiceChannel.id
        ) {
            return message.reply(
                "لازم تكون بنفس الروم الصوتي الموجود فيه البوت."
            );
        }

        const currentTrack = queue.currentTrack;

        try {
            const skipped = queue.node.skip();

            if (!skipped) {
                return message.reply(
                    "ما قدرت أتخطى الأغنية الحالية."
                );
            }

            return message.reply(
                currentTrack
                    ? `تم تخطي: **${currentTrack.title}**`
                    : "تم تخطي الأغنية الحالية."
            );
        } catch (error) {
            console.error("Skip Command Error:", error);

            return message.reply(
                "صار خطأ أثناء محاولة تخطي الأغنية."
            );
        }
    }
};