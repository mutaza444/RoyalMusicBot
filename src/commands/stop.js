module.exports = {
    name: "stop",
    description: "إيقاف الموسيقى ومسح قائمة التشغيل",

    async execute(message, args, client) {
        const memberVoiceChannel = message.member?.voice?.channel;

        if (!memberVoiceChannel) {
            return message.reply(
                "لازم تكون داخل روم صوتي حتى توقف الموسيقى."
            );
        }

        if (!client.player) {
            return message.reply(
                "نظام الموسيقى غير جاهز حاليًا."
            );
        }

        const queue = client.player.nodes.get(message.guild.id);

        if (!queue) {
            return message.reply(
                "ما في قائمة تشغيل موجودة حاليًا."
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

        try {
            const currentTrack = queue.currentTrack;

            queue.delete();

            return message.reply(
                currentTrack
                    ? `تم إيقاف **${currentTrack.title}** ومسح قائمة التشغيل.`
                    : "تم إيقاف الموسيقى ومسح قائمة التشغيل."
            );
        } catch (error) {
            console.error("Stop Command Error:", error);

            return message.reply(
                "صار خطأ أثناء إيقاف الموسيقى."
            );
        }
    }
};