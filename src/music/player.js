const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder
} = require("discord.js");

const {
    Player,
    QueueRepeatMode
} = require("discord-player");

const {
    DefaultExtractors
} = require("@discord-player/extractor");

const BOT_NAME = "RoyalMusic";
const EMBED_COLOR = "#5865F2";
const UPDATE_INTERVAL = 8000;

function formatTime(milliseconds) {
    if (
        typeof milliseconds !== "number" ||
        Number.isNaN(milliseconds) ||
        milliseconds < 0
    ) {
        return "00:00";
    }

    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
        return [
            String(hours).padStart(2, "0"),
            String(minutes).padStart(2, "0"),
            String(seconds).padStart(2, "0")
        ].join(":");
    }

    return [
        String(minutes).padStart(2, "0"),
        String(seconds).padStart(2, "0")
    ].join(":");
}

function formatNumber(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return null;
    }

    return new Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1
    }).format(number);
}

function getPlaybackData(queue, track) {
    let currentMilliseconds = 0;
    let totalMilliseconds =
        track?.durationMS ||
        track?.raw?.durationMS ||
        0;

    try {
        const timestamp = queue.node.getTimestamp?.();

        if (typeof timestamp?.current?.value === "number") {
            currentMilliseconds = timestamp.current.value;
        }

        if (typeof timestamp?.total?.value === "number") {
            totalMilliseconds = timestamp.total.value;
        }
    } catch {
        currentMilliseconds = 0;
    }

    return {
        currentMilliseconds,
        totalMilliseconds,
        currentLabel: formatTime(currentMilliseconds),
        totalLabel:
            track?.duration ||
            formatTime(totalMilliseconds)
    };
}

function createProgressBar(current, total) {
    const length = 16;

    if (
        !Number.isFinite(current) ||
        !Number.isFinite(total) ||
        total <= 0
    ) {
        return "🔘━━━━━━━━━━━━━━━";
    }

    const percentage = Math.min(
        Math.max(current / total, 0),
        1
    );

    const markerPosition = Math.round(
        percentage * (length - 1)
    );

    let bar = "";

    for (let index = 0; index < length; index += 1) {
        if (index === markerPosition) {
            bar += "🔘";
        } else if (index < markerPosition) {
            bar += "━";
        } else {
            bar += "─";
        }
    }

    return bar;
}

function getSourceInformation(track) {
    const rawSource = String(
        track?.source ||
        track?.raw?.source ||
        track?.extractor?.identifier ||
        ""
    ).toLowerCase();

    if (
        rawSource.includes("youtube") ||
        rawSource.includes("youtubecom")
    ) {
        return {
            name: "YouTube",
            emoji: "🔴"
        };
    }

    if (rawSource.includes("spotify")) {
        return {
            name: "Spotify",
            emoji: "🟢"
        };
    }

    if (rawSource.includes("soundcloud")) {
        return {
            name: "SoundCloud",
            emoji: "🟠"
        };
    }

    if (rawSource.includes("apple")) {
        return {
            name: "Apple Music",
            emoji: "🍎"
        };
    }

    return {
        name: track?.source || "Music",
        emoji: "🎧"
    };
}

function getRepeatLabel(queue) {
    switch (queue.repeatMode) {
        case QueueRepeatMode.TRACK:
            return "الأغنية";

        case QueueRepeatMode.QUEUE:
            return "القائمة";

        case QueueRepeatMode.AUTOPLAY:
            return "تلقائي";

        default:
            return "متوقف";
    }
}

function getYouTubeStatistics(track) {
    const raw = track?.raw || {};

    const views =
        raw.views ||
        raw.viewCount ||
        raw.playCount ||
        track?.views;

    const likes =
        raw.likes ||
        raw.likeCount ||
        track?.likes;

    const uploadDate =
        raw.uploadedAt ||
        raw.uploadDate ||
        raw.publishDate ||
        raw.publishedAt ||
        raw.releaseDate;

    return {
        views: formatNumber(views),
        likes: formatNumber(likes),
        uploadDate: uploadDate
            ? String(uploadDate)
            : null
    };
}

function createMainButtons(queue) {
    const paused = queue.node.isPaused();
    const repeatEnabled =
        queue.repeatMode !== QueueRepeatMode.OFF;

    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("music_previous")
            .setEmoji("⏮️")
            .setLabel("السابق")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_pause_resume")
            .setEmoji(paused ? "▶️" : "⏸️")
            .setLabel(paused ? "استكمال" : "إيقاف مؤقت")
            .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
            .setCustomId("music_skip")
            .setEmoji("⏭️")
            .setLabel("تخطي")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_shuffle")
            .setEmoji("🔀")
            .setLabel("خلط")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_loop")
            .setEmoji("🔁")
            .setLabel("تكرار")
            .setStyle(
                repeatEnabled
                    ? ButtonStyle.Success
                    : ButtonStyle.Secondary
            )
    );
}

function createVolumeButtons(queue) {
    const volume = queue.node.volume ?? 80;

    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("music_stop")
            .setEmoji("⏹️")
            .setLabel("إيقاف")
            .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
            .setCustomId("music_mute")
            .setEmoji(volume === 0 ? "🔊" : "🔇")
            .setLabel(volume === 0 ? "إلغاء الكتم" : "كتم")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_volume_down")
            .setEmoji("🔉")
            .setLabel("-10")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_volume_up")
            .setEmoji("🔊")
            .setLabel("+10")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_queue")
            .setEmoji("📃")
            .setLabel("القائمة")
            .setStyle(ButtonStyle.Secondary)
    );
}

function createComponents(queue) {
    return [
        createMainButtons(queue),
        createVolumeButtons(queue)
    ];
}

function createNowPlayingEmbed(queue, track) {
    const client = queue.player.client;
    const guild = queue.guild;

    const botAvatar =
        client.user?.displayAvatarURL({
            size: 256
        });

    const guildIcon =
        guild?.iconURL({
            size: 256
        });

    const requestedBy =
        track?.requestedBy ||
        queue.metadata?.requestedBy ||
        "غير معروف";

    const playback = getPlaybackData(queue, track);

    const progressBar = createProgressBar(
        playback.currentMilliseconds,
        playback.totalMilliseconds
    );

    const source = getSourceInformation(track);
    const statistics = getYouTubeStatistics(track);

    const queueSize = queue.tracks?.size || 0;
    const volume = queue.node.volume ?? 80;
    const repeat = getRepeatLabel(queue);

    const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setAuthor({
            name: `${BOT_NAME} • يتم التشغيل الآن`,
            iconURL: botAvatar
        })
        .setTitle(`🎵 ${track?.title || "أغنية غير معروفة"}`)
        .setDescription(
            [
                `${source.emoji} **Playing from ${source.name}**`,
                "",
                `👤 **الفنان:** ${track?.author || "غير معروف"}`,
                `⏱️ **المدة:** ${playback.totalLabel}`,
                `🔊 **الصوت:** ${volume}%`,
                `📃 **القائمة:** ${queueSize} أغنية`,
                `👑 **طلبها:** ${requestedBy}`,
                `🔁 **Loop:** ${repeat}`,
                "",
                `\`${playback.currentLabel}\`  ${progressBar}  \`${playback.totalLabel}\``
            ].join("\n")
        )
        .setFooter({
            text: `${guild?.name || "Discord Server"} • تحديث كل 8 ثوانٍ`,
            iconURL: guildIcon
        });

    if (track?.url) {
        embed.setURL(track.url);
    }

    if (track?.thumbnail) {
        embed.setImage(track.thumbnail);
    }

    const extraInformation = [];

    if (source.name === "YouTube") {
        if (statistics.views) {
            extraInformation.push({
                name: "❤️ المشاهدات",
                value: statistics.views,
                inline: true
            });
        }

        if (statistics.likes) {
            extraInformation.push({
                name: "👍 الإعجابات",
                value: statistics.likes,
                inline: true
            });
        }

        if (statistics.uploadDate) {
            extraInformation.push({
                name: "📅 تاريخ النشر",
                value: statistics.uploadDate,
                inline: true
            });
        }
    }

    if (extraInformation.length > 0) {
        embed.addFields(extraInformation);
    }

    return embed;
}

function createStoppedEmbed(queue, description) {
    const client = queue.player.client;
    const guild = queue.guild;

    return new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setAuthor({
            name: BOT_NAME,
            iconURL: client.user?.displayAvatarURL({
                size: 256
            })
        })
        .setTitle("⏹️ تم إيقاف الموسيقى")
        .setDescription(description)
        .setFooter({
            text: guild?.name || "Discord Server",
            iconURL: guild?.iconURL({
                size: 256
            })
        });
}

async function memberCanControl(interaction, queue) {
    const memberVoice =
        interaction.member?.voice?.channel;

    const botVoice =
        interaction.guild?.members?.me?.voice?.channel;

    if (!memberVoice) {
        await interaction.reply({
            content:
                "لازم تدخل روم صوتي حتى تستخدم أزرار التحكم.",
            ephemeral: true
        });

        return false;
    }

    if (
        botVoice &&
        memberVoice.id !== botVoice.id
    ) {
        await interaction.reply({
            content:
                "لازم تكون بنفس الروم الصوتي الموجود فيه البوت.",
            ephemeral: true
        });

        return false;
    }

    if (!queue) {
        await interaction.reply({
            content:
                "ما في قائمة تشغيل موجودة حاليًا.",
            ephemeral: true
        });

        return false;
    }

    return true;
}

async function updateInterface(queue) {
    const message =
        queue.metadata?.nowPlayingMessage;

    const track = queue.currentTrack;

    if (!message || !track) {
        return;
    }

    await message.edit({
        content: "",
        embeds: [
            createNowPlayingEmbed(queue, track)
        ],
        components: createComponents(queue)
    });
}

function stopProgressUpdater(queue) {
    if (queue.metadata?.progressInterval) {
        clearInterval(
            queue.metadata.progressInterval
        );

        queue.metadata.progressInterval = null;
    }
}

function startProgressUpdater(queue) {
    stopProgressUpdater(queue);

    queue.metadata.progressInterval =
        setInterval(async () => {
            try {
                await updateInterface(queue);
            } catch (error) {
                console.error(
                    "Progress Update Error:",
                    error
                );
            }
        }, UPDATE_INTERVAL);
}

async function showQueue(interaction, queue) {
    const current = queue.currentTrack;
    const upcoming = queue.tracks.toArray().slice(0, 10);

    const lines = [];

    if (current) {
        lines.push(
            `**يتم تشغيلها:**\n🎵 ${current.title}`
        );
    }

    if (upcoming.length > 0) {
        lines.push(
            "",
            "**الأغاني القادمة:**",
            ...upcoming.map(
                (track, index) =>
                    `${index + 1}. ${track.title} — ${track.duration || "غير معروف"}`
            )
        );
    } else {
        lines.push(
            "",
            "لا توجد أغاني قادمة في القائمة."
        );
    }

    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor(EMBED_COLOR)
                .setTitle("📃 قائمة التشغيل")
                .setDescription(lines.join("\n"))
                .setFooter({
                    text:
                        interaction.guild?.name ||
                        "Discord Server",
                    iconURL:
                        interaction.guild?.iconURL({
                            size: 256
                        })
                })
        ],
        ephemeral: true
    });
}

async function handlePrevious(interaction, queue) {
    try {
        const previousTrack =
            queue.history?.previousTrack ||
            queue.history?.previous;

        if (!previousTrack) {
            await interaction.reply({
                content:
                    "ما في أغنية سابقة للرجوع إليها.",
                ephemeral: true
            });

            return;
        }

        if (
            typeof queue.history.previous === "function"
        ) {
            await interaction.deferUpdate();
            await queue.history.previous();
            return;
        }

        await interaction.reply({
            content:
                "ميزة الرجوع للأغنية السابقة غير متاحة مع النسخة الحالية.",
            ephemeral: true
        });
    } catch (error) {
        console.error(
            "Previous Track Error:",
            error
        );

        if (
            !interaction.replied &&
            !interaction.deferred
        ) {
            await interaction.reply({
                content:
                    "ما قدرت أرجع للأغنية السابقة.",
                ephemeral: true
            });
        }
    }
}

function getNextRepeatMode(queue) {
    switch (queue.repeatMode) {
        case QueueRepeatMode.OFF:
            return QueueRepeatMode.TRACK;

        case QueueRepeatMode.TRACK:
            return QueueRepeatMode.QUEUE;

        default:
            return QueueRepeatMode.OFF;
    }
}

async function attachButtonCollector(message, queue) {
    if (queue.metadata.controlCollector) {
        return;
    }

    const collector =
        message.createMessageComponentCollector();

    queue.metadata.controlCollector = collector;

    collector.on(
        "collect",
        async (interaction) => {
            try {
                const currentQueue =
                    queue.player.nodes.get(
                        interaction.guildId
                    );

                const allowed =
                    await memberCanControl(
                        interaction,
                        currentQueue
                    );

                if (!allowed) {
                    return;
                }

                switch (interaction.customId) {
                    case "music_previous": {
                        await handlePrevious(
                            interaction,
                            currentQueue
                        );

                        return;
                    }

                    case "music_pause_resume": {
                        const paused =
                            currentQueue.node.isPaused();

                        currentQueue.node.setPaused(
                            !paused
                        );

                        await interaction.update({
                            embeds: [
                                createNowPlayingEmbed(
                                    currentQueue,
                                    currentQueue.currentTrack
                                )
                            ],
                            components:
                                createComponents(
                                    currentQueue
                                )
                        });

                        return;
                    }

                    case "music_skip": {
                        if (
                            !currentQueue.currentTrack
                        ) {
                            await interaction.reply({
                                content:
                                    "ما في أغنية شغالة حاليًا.",
                                ephemeral: true
                            });

                            return;
                        }

                        const skipped =
                            currentQueue.node.skip();

                        if (!skipped) {
                            await interaction.reply({
                                content:
                                    "ما قدرت أتخطى الأغنية.",
                                ephemeral: true
                            });

                            return;
                        }

                        await interaction.deferUpdate();
                        return;
                    }

                    case "music_shuffle": {
                        if (
                            currentQueue.tracks.size < 2
                        ) {
                            await interaction.reply({
                                content:
                                    "لازم يكون في أغنيتين قادمتين على الأقل حتى أخلط القائمة.",
                                ephemeral: true
                            });

                            return;
                        }

                        currentQueue.tracks.shuffle();

                        await interaction.reply({
                            content:
                                "تم خلط قائمة التشغيل.",
                            ephemeral: true
                        });

                        return;
                    }

                    case "music_loop": {
                        const nextMode =
                            getNextRepeatMode(
                                currentQueue
                            );

                        currentQueue.setRepeatMode(
                            nextMode
                        );

                        await interaction.update({
                            embeds: [
                                createNowPlayingEmbed(
                                    currentQueue,
                                    currentQueue.currentTrack
                                )
                            ],
                            components:
                                createComponents(
                                    currentQueue
                                )
                        });

                        return;
                    }

                    case "music_stop": {
                        stopProgressUpdater(
                            currentQueue
                        );

                        await interaction.update({
                            embeds: [
                                createStoppedEmbed(
                                    currentQueue,
                                    "تم إيقاف التشغيل ومسح قائمة الأغاني."
                                )
                            ],
                            components: []
                        });

                        collector.stop();
                        currentQueue.delete();
                        return;
                    }

                    case "music_mute": {
                        const currentVolume =
                            currentQueue.node.volume ?? 80;

                        if (currentVolume === 0) {
                            const oldVolume =
                                currentQueue.metadata
                                    ?.volumeBeforeMute ||
                                80;

                            currentQueue.node.setVolume(
                                oldVolume
                            );
                        } else {
                            currentQueue.metadata.volumeBeforeMute =
                                currentVolume;

                            currentQueue.node.setVolume(0);
                        }

                        await interaction.update({
                            embeds: [
                                createNowPlayingEmbed(
                                    currentQueue,
                                    currentQueue.currentTrack
                                )
                            ],
                            components:
                                createComponents(
                                    currentQueue
                                )
                        });

                        return;
                    }

                    case "music_volume_down": {
                        const volume =
                            currentQueue.node.volume ?? 80;

                        currentQueue.node.setVolume(
                            Math.max(volume - 10, 0)
                        );

                        await interaction.update({
                            embeds: [
                                createNowPlayingEmbed(
                                    currentQueue,
                                    currentQueue.currentTrack
                                )
                            ],
                            components:
                                createComponents(
                                    currentQueue
                                )
                        });

                        return;
                    }

                    case "music_volume_up": {
                        const volume =
                            currentQueue.node.volume ?? 80;

                        currentQueue.node.setVolume(
                            Math.min(volume + 10, 100)
                        );

                        await interaction.update({
                            embeds: [
                                createNowPlayingEmbed(
                                    currentQueue,
                                    currentQueue.currentTrack
                                )
                            ],
                            components:
                                createComponents(
                                    currentQueue
                                )
                        });

                        return;
                    }

                    case "music_queue": {
                        await showQueue(
                            interaction,
                            currentQueue
                        );

                        return;
                    }

                    default: {
                        await interaction.reply({
                            content:
                                "زر غير معروف.",
                            ephemeral: true
                        });
                    }
                }
            } catch (error) {
                console.error(
                    "Music Button Error:",
                    error
                );

                if (
                    !interaction.replied &&
                    !interaction.deferred
                ) {
                    await interaction
                        .reply({
                            content:
                                "صار خطأ أثناء تنفيذ هذا الإجراء.",
                            ephemeral: true
                        })
                        .catch(() => {});
                }
            }
        }
    );

    collector.on("end", () => {
        if (queue.metadata) {
            queue.metadata.controlCollector = null;
        }
    });
}

async function createMusicPlayer(client) {
    const player = new Player(client);

    await player.extractors.loadMulti(
        DefaultExtractors
    );

    player.events.on(
        "playerStart",
        async (queue, track) => {
            try {
                const payload = {
                    content: "",
                    embeds: [
                        createNowPlayingEmbed(
                            queue,
                            track
                        )
                    ],
                    components:
                        createComponents(queue)
                };

                if (
                    queue.metadata
                        ?.nowPlayingMessage
                ) {
                    await queue.metadata.nowPlayingMessage.edit(
                        payload
                    );

                    startProgressUpdater(queue);
                    return;
                }

                const message =
                    await queue.metadata.channel.send(
                        payload
                    );

                queue.metadata.nowPlayingMessage =
                    message;

                await attachButtonCollector(
                    message,
                    queue
                );

                startProgressUpdater(queue);
            } catch (error) {
                console.error(
                    "Now Playing Interface Error:",
                    error
                );
            }
        }
    );

    /*
     * لا نستخدم audioTrackAdd هنا حتى لا يرسل
     * رسالة إضافية عند إضافة أغنية.
     */

    player.events.on(
        "emptyQueue",
        async (queue) => {
            stopProgressUpdater(queue);

            try {
                const message =
                    queue.metadata
                        ?.nowPlayingMessage;

                if (message) {
                    await message.edit({
                        embeds: [
                            createStoppedEmbed(
                                queue,
                                "انتهت جميع الأغاني الموجودة في القائمة."
                            )
                        ],
                        components: []
                    });
                }

                queue.metadata
                    ?.controlCollector
                    ?.stop();
            } catch (error) {
                console.error(
                    "Empty Queue Error:",
                    error
                );
            }
        }
    );

    player.events.on(
        "playerError",
        (queue, error) => {
            console.error(
                "Music Player Error:",
                error
            );

            stopProgressUpdater(queue);
        }
    );

    player.events.on(
        "error",
        (queue, error) => {
            console.error(
                "Queue Error:",
                error
            );
        }
    );

    return player;
}

module.exports = createMusicPlayer;