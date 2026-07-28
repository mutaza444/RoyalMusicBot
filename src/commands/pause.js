module.exports = {
    name: "pause",
    description: "إيقاف الأغنية مؤقتًا",

    async execute(message, args, client) {
        const memberVoiceChannel = message.member?.voice?.channel;

        if (!memberVoiceChannel) {
            return message.reply(
                "لازم تكون داخل روم صوتي حتى توقف الأغنية مؤقتًا."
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
                "ما في أغنية شغالة حاليًا."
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

        if (queue.node.isPaused()) {
            return message.reply(
                "الأغنية متوقفة مؤقتًا من الأساس."
            );
        }

        try {
            queue.node.setPaused(true);

            return message.reply(
                `تم إيقاف **${queue.currentTrack?.title || "الأغنية الحالية"}** مؤقتًا.`
            );
        } catch (error) {
            console.error("Pause Command Error:", error);

            return message.reply(
                "صار خطأ أثناء إيقاف الأغنية مؤقتًا."
            );
        }
    }
};