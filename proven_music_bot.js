const { Client, GatewayIntentBits } = require('discord.js');
const { 
    joinVoiceChannel, 
    createAudioPlayer, 
    createAudioResource,
    StreamType,
    AudioPlayerStatus,
    VoiceConnectionStatus,
    demuxProbe,
    generateDependencyReport,
    entersState
} = require('@discordjs/voice');
const ytdl = require('@distube/ytdl-core');
const { search } = require('play-dl');
require('dotenv').config();

console.log('🎵 PROVEN MUSIC BOT PATTERNS');
console.log('Based on successful Discord music bots like Rythm, MEE6, etc.');
console.log('═'.repeat(60));
console.log(generateDependencyReport());

class ProvenMusicBot {
    constructor() {
        this.connections = new Map();
        this.players = new Map();
        this.queues = new Map();
    }

    async createConnection(channel) {
        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: channel.guild.id,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: false, // Important: don't self-deafen
            selfMute: false  // Important: don't self-mute
        });

        // Store connection
        this.connections.set(channel.guild.id, connection);

        // Handle connection state changes (like successful bots do)
        connection.on(VoiceConnectionStatus.Ready, () => {
            console.log('🔊 Voice connection established and ready');
        });

        connection.on(VoiceConnectionStatus.Disconnected, async () => {
            console.log('🔌 Voice connection lost, attempting reconnection...');
            try {
                await entersState(connection, VoiceConnectionStatus.Connecting, 5_000);
                console.log('✅ Reconnection successful');
            } catch (error) {
                console.log('❌ Reconnection failed, destroying connection');
                connection.destroy();
                this.connections.delete(channel.guild.id);
            }
        });

        return connection;
    }

    async createPlayer(guildId) {
        const player = createAudioPlayer({
            behaviors: {
                noSubscriber: 'pause', // Pause when no one is listening
                maxMissedFrames: Math.round(5000 / 20) // 5 seconds of missed frames
            }
        });

        this.players.set(guildId, player);

        // Handle player state changes
        player.on(AudioPlayerStatus.Playing, () => {
            console.log('▶️ Audio player is playing');
        });

        player.on(AudioPlayerStatus.Idle, () => {
            console.log('⏸️ Audio player is idle - checking for next track');
            this.playNext(guildId);
        });

        player.on('error', error => {
            console.error('❌ Audio player error:', error);
            this.playNext(guildId); // Try to recover by playing next track
        });

        return player;
    }

    async playTrack(guildId, url, title) {
        try {
            console.log(`🎵 Playing: ${title}`);
            console.log(`🔗 URL: ${url}`);

            // Method 1: Use ytdl-core with proven settings (like Rythm bot)
            console.log('📡 Method 1: ytdl-core with Rythm-like settings...');
            
            const stream = ytdl(url, {
                filter: 'audioonly',
                quality: 'highestaudio',
                highWaterMark: 1 << 25, // 32MB buffer
                dlChunkSize: 0, // Disable chunking
                liveBuffer: 20000, // 20s live buffer
                requestOptions: {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    }
                }
            });

            // Use demuxProbe like successful bots do
            const probe = await demuxProbe(stream);
            console.log('🔍 Stream probe results:', {
                type: probe.type,
                codec: probe.stream?.codec,
                container: probe.stream?.container
            });

            const resource = createAudioResource(probe.stream, {
                metadata: { title: title },
                inputType: probe.type,
                inlineVolume: true
            });

            const player = this.players.get(guildId);
            if (player) {
                player.play(resource);
                return true;
            }

            return false;

        } catch (error) {
            console.error('❌ Method 1 failed:', error.message);
            
            // Method 2: Fallback to direct stream (like MEE6)
            try {
                console.log('📡 Method 2: Direct stream fallback...');
                
                const directStream = ytdl(url, {
                    filter: 'audioonly',
                    quality: 'lowestaudio', // Use lowest quality for reliability
                    highWaterMark: 1 << 23 // Smaller buffer
                });

                const resource = createAudioResource(directStream, {
                    inputType: StreamType.Arbitrary,
                    inlineVolume: true
                });

                const player = this.players.get(guildId);
                if (player) {
                    player.play(resource);
                    return true;
                }

            } catch (error2) {
                console.error('❌ Method 2 also failed:', error2.message);
                
                // Method 3: Last resort - use search result direct URL
                try {
                    console.log('📡 Method 3: Search result direct URL...');
                    
                    // Re-search to get fresh URL
                    const searchResults = await search(title, { limit: 1, source: { youtube: 'video' } });
                    if (searchResults.length > 0) {
                        const freshUrl = searchResults[0].url;
                        console.log('🔄 Using fresh URL:', freshUrl);
                        
                        const freshStream = ytdl(freshUrl, {
                            filter: 'audioonly',
                            quality: 'highestaudio'
                        });

                        const resource = createAudioResource(freshStream, {
                            inputType: StreamType.Arbitrary
                        });

                        const player = this.players.get(guildId);
                        if (player) {
                            player.play(resource);
                            return true;
                        }
                    }
                } catch (error3) {
                    console.error('❌ All methods failed:', error3.message);
                }
            }
        }

        return false;
    }

    async playNext(guildId) {
        const queue = this.queues.get(guildId) || [];
        if (queue.length === 0) {
            console.log('📭 Queue is empty');
            return;
        }

        const nextTrack = queue.shift();
        this.queues.set(guildId, queue);
        
        await this.playTrack(guildId, nextTrack.url, nextTrack.title);
    }

    addToQueue(guildId, track) {
        if (!this.queues.has(guildId)) {
            this.queues.set(guildId, []);
        }
        this.queues.get(guildId).push(track);
    }
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const musicBot = new ProvenMusicBot();

client.once('ready', () => {
    console.log(`✅ Proven music bot ready: ${client.user.tag}`);
    console.log('🎯 Commands:');
    console.log('  !proven <song> - Play using proven bot patterns');
    console.log('  !pjoin - Join voice channel');
    console.log('  !pskip - Skip current track');
    console.log('  !pqueue - Show queue');
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const args = message.content.trim().split(/ +/);
    const command = args.shift().toLowerCase();

    switch (command) {
        case '!pjoin':
            if (!message.member.voice.channel) {
                return message.reply('❌ Join a voice channel first!');
            }

            try {
                console.log('🔗 Creating proven connection...');
                const connection = await musicBot.createConnection(message.member.voice.channel);
                const player = await musicBot.createPlayer(message.guild.id);
                
                connection.subscribe(player);
                
                message.reply('✅ Connected using proven bot patterns!');
                
            } catch (error) {
                console.error('❌ Connection failed:', error);
                message.reply(`❌ Connection failed: ${error.message}`);
            }
            break;

        case '!proven':
            try {
                console.log('📝 Proven command received');
                
                if (!message.member.voice.channel) {
                    console.log('❌ User not in voice channel');
                    return message.reply('❌ Join a voice channel first!');
                }

                const query = args.join(' ');
                console.log(`🔍 Query: "${query}"`);
                
                if (!query) {
                    console.log('❌ No query provided');
                    return message.reply('❌ Please provide a song name!');
                }

                console.log(`🔍 Searching for: ${query}`);
                message.reply(`🔍 Searching for: ${query}...`);
                
                const searchResults = await search(query, { limit: 1, source: { youtube: 'video' } });
                console.log(`📊 Search results: ${searchResults.length}`);
                
                if (searchResults.length === 0) {
                    console.log('❌ No search results');
                    return message.reply('❌ No results found!');
                }

                const video = searchResults[0];
                console.log(`✅ Found: ${video.title}`);
                console.log(`🔗 URL: ${video.url}`);

                // Ensure connection exists
                if (!musicBot.connections.has(message.guild.id)) {
                    console.log('🔗 Creating new connection...');
                    const connection = await musicBot.createConnection(message.member.voice.channel);
                    const player = await musicBot.createPlayer(message.guild.id);
                    connection.subscribe(player);
                    console.log('✅ Connection and player created');
                }

                // Add to queue
                console.log('📊 Adding to queue...');
                musicBot.addToQueue(message.guild.id, {
                    title: video.title,
                    url: video.url,
                    duration: video.durationInSec
                });

                message.reply(`🎵 **${video.title}** added to queue!`);

                // If nothing is playing, start immediately
                const player = musicBot.players.get(message.guild.id);
                console.log(`🎮 Player status: ${player ? player.state.status : 'no player'}`);
                
                if (player && player.state.status === AudioPlayerStatus.Idle) {
                    console.log('▶️ Starting playback...');
                    await musicBot.playNext(message.guild.id);
                } else {
                    console.log('⏸️ Player busy or not found');
                }

            } catch (error) {
                console.error('❌ Proven command error:', error);
                console.error('Stack:', error.stack);
                message.reply(`❌ Error: ${error.message}`);
            }
            break;

        case '!pskip':
            const player = musicBot.players.get(message.guild.id);
            if (player) {
                player.stop();
                message.reply('⏭️ Skipped!');
            } else {
                message.reply('❌ Nothing is playing!');
            }
            break;

        case '!pqueue':
            const queue = musicBot.queues.get(message.guild.id) || [];
            if (queue.length === 0) {
                return message.reply('📭 Queue is empty!');
            }

            const queueList = queue.slice(0, 10).map((track, i) => 
                `${i + 1}. **${track.title}** (${Math.floor(track.duration / 60)}:${(track.duration % 60).toString().padStart(2, '0')})`
            ).join('\n');

            message.reply(`🎵 **Queue (${queue.length} tracks)**\n${queueList}${queue.length > 10 ? `\n...and ${queue.length - 10} more` : ''}`);
            break;
    }
});

client.login(process.env.DISCORD_TOKEN).catch(console.error);
