module.exports = {
    name: "resume",
    description: "استكمال تشغيل الأغنية",

    async execute(message, args, client) {
        const memberVoiceChannel = message.member?.voice?.channel;

        if (!memberVoiceChannel) {
            return message.reply(
                "لازم تكون داخل روم صوتي حتى تكمل تشغيل الأغنية."
            );
        }

        if (!client.player) {
            return message.reply(
                "نظام الموسيقى غير جاهز حاليًا."
            );
        }

        const queue = client.player.nodes.get(message.guild.id);

        if (!queue || !queue.currentTrack) {
            return message.reply(
                "ما في أغنية موجودة حاليًا."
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

        if (!queue.node.isPaused()) {
            return message.reply(
                "الأغنية شغالة حاليًا ومش متوقفة."
            );
        }

        try {
            queue.node.setPaused(false);

            return message.reply(
                `تم استكمال تشغيل **${queue.currentTrack.title}**.`
            );
        } catch (error) {
            console.error("Resume Command Error:", error);

            return message.reply(
                "صار خطأ أثناء استكمال تشغيل الأغنية."
            );
        }
    }
};