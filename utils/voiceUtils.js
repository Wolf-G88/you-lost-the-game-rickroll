const { 
    joinVoiceChannel, 
    createAudioPlayer, 
    createAudioResource, 
    StreamType, 
    AudioPlayerStatus,
    VoiceConnectionStatus,
    generateDependencyReport,
    getVoiceConnection
} = require('@discordjs/voice');
const ytdl = require('@distube/ytdl-core');
const { search } = require('play-dl');
const fs = require('fs');
const path = require('path');
const gtts = require('node-gtts')('en');

class VoiceManager {
    constructor() {
        this.connections = new Map(); // guildId -> connection
        this.players = new Map(); // guildId -> player
        this.queues = new Map(); // guildId -> queue array
        this.currentTrack = new Map(); // guildId -> current track info
        
        console.log('🎵 Voice system initialized');
        console.log(generateDependencyReport());
    }

    // Join a voice channel
    async joinChannel(channel) {
        try {
            const connection = joinVoiceChannel({
                channelId: channel.id,
                guildId: channel.guild.id,
                adapterCreator: channel.guild.voiceAdapterCreator,
            });

            this.connections.set(channel.guild.id, connection);

            // Create audio player for this guild
            const player = createAudioPlayer();
            this.players.set(channel.guild.id, player);
            connection.subscribe(player);

            // Handle connection events
            connection.on(VoiceConnectionStatus.Ready, () => {
                console.log(`🔊 Voice connection ready in ${channel.guild.name}`);
            });

            connection.on(VoiceConnectionStatus.Disconnected, () => {
                console.log(`🔇 Voice connection disconnected in ${channel.guild.name}`);
            });

            // Handle player events
            player.on(AudioPlayerStatus.Playing, () => {
                console.log('🎵 Audio player started playing');
            });

            player.on(AudioPlayerStatus.Idle, () => {
                console.log('⏸️ Audio player is idle');
                // Add a small delay to prevent premature queue processing during buffering
                setTimeout(() => {
                    // Only process next track if player is still idle and we have tracks
                    if (player.state.status === AudioPlayerStatus.Idle) {
                        console.log('🔄 Processing next track after idle timeout');
                        this.playNext(channel.guild.id);
                    } else {
                        console.log('🎵 Player is no longer idle, skipping queue processing');
                    }
                }, 2000); // 2 second delay
            });

            player.on('error', error => {
                console.error('❌ Audio player error:', error);
            });

            return connection;
        } catch (error) {
            console.error('❌ Error joining voice channel:', error);
            throw error;
        }
    }

    // Leave voice channel
    leaveChannel(guildId) {
        const connection = this.connections.get(guildId);
        if (connection) {
            connection.destroy();
            this.connections.delete(guildId);
            this.players.delete(guildId);
            this.queues.delete(guildId);
            this.currentTrack.delete(guildId);
            console.log('🚪 Left voice channel');
        }
    }

    // Get voice connection for guild
    getConnection(guildId) {
        return this.connections.get(guildId);
    }

    // Get audio player for guild
    getPlayer(guildId) {
        return this.players.get(guildId);
    }

    // Add song to queue
    addToQueue(guildId, track) {
        if (!this.queues.has(guildId)) {
            this.queues.set(guildId, []);
        }
        this.queues.get(guildId).push(track);
    }

    // Get queue for guild
    getQueue(guildId) {
        return this.queues.get(guildId) || [];
    }

    // Clear queue
    clearQueue(guildId) {
        this.queues.set(guildId, []);
    }

    // Play next song in queue
    async playNext(guildId) {
        console.log(`🎵 PlayNext called for guild ${guildId}`);
        const queue = this.getQueue(guildId);
        const player = this.getPlayer(guildId);

        console.log(`📊 Queue length: ${queue.length}`);
        console.log(`🎮 Player exists: ${!!player}`);
        if (player) {
            console.log(`🎮 Player status: ${player.state.status}`);
        }

        if (queue.length === 0 || !player) {
            console.log('❌ No tracks in queue or no player');
            this.currentTrack.delete(guildId);
            return false;
        }

        const track = queue.shift();
        this.currentTrack.set(guildId, track);
        console.log(`🎵 Now playing: ${track.title}`);

        try {
            let resource;
            
            if (track.type === 'youtube') {
                console.log(`🔍 Creating YouTube stream for: ${track.url}`);
                const stream = ytdl(track.url, { 
                    filter: 'audioonly',
                    quality: 'highestaudio',
                    highWaterMark: 1 << 25
                });
                
                console.log('🎧 Creating audio resource with FFmpeg processing...');
                // Use FFmpeg to ensure Discord-compatible audio format
                const ffmpegArgs = [
                    '-analyzeduration', '0',
                    '-loglevel', '0',
                    '-f', 's16le',
                    '-ar', '48000',
                    '-ac', '2'
                ];
                
                resource = createAudioResource(stream, {
                    inputType: StreamType.Arbitrary,
                    inlineVolume: true,
                    metadata: {
                        title: track.title
                    }
                });
                
                console.log('✅ Audio resource created with Discord-optimized settings');
                
                // Monitor stream events
                stream.on('error', (error) => {
                    console.error('❌ YouTube stream error:', error);
                });
                
                stream.on('info', (info) => {
                    console.log('ℹ️ Stream info received');
                });
                
            } else if (track.type === 'tts') {
                // Text-to-speech
                resource = createAudioResource(track.stream, {
                    inputType: StreamType.Arbitrary,
                });
            } else if (track.type === 'file') {
                // Local audio file
                resource = createAudioResource(track.path);
            }

            console.log('▶️ Starting playback...');
            player.play(resource);
            
            // Monitor resource events
            resource.playStream.on('error', (error) => {
                console.error('❌ Resource stream error:', error);
            });
            
            console.log('✅ Playback initiated successfully');
            return true;
        } catch (error) {
            console.error('❌ Error playing track:', error);
            console.error('Stack trace:', error.stack);
            return this.playNext(guildId); // Try next song
        }
    }

    // Play music from YouTube
    async playYouTube(guildId, query) {
        try {
            console.log(`🔍 Searching for: ${query}`);
            // Search for the video
            const searchResults = await search(query, { limit: 1, source: { youtube: 'video' } });
            
            if (searchResults.length === 0) {
                throw new Error('No results found');
            }

            const video = searchResults[0];
            console.log(`✅ Found video: ${video.title}`);
            const track = {
                type: 'youtube',
                title: video.title,
                url: video.url,
                duration: video.durationInSec,
                thumbnail: video.thumbnails[0]?.url,
                requestedBy: 'User'
            };

            this.addToQueue(guildId, track);
            console.log(`📊 Added to queue. Queue length now: ${this.getQueue(guildId).length}`);

            // Always try to start playback, regardless of player status
            const player = this.getPlayer(guildId);
            console.log(`🎮 Player status before playNext: ${player ? player.state.status : 'no player'}`);
            
            if (player) {
                await this.playNext(guildId);
            } else {
                console.log('❌ No player found for guild');
            }

            return track;
        } catch (error) {
            console.error('❌ Error playing YouTube:', error);
            throw error;
        }
    }

    // Create TTS audio
    async createTTS(text, options = {}) {
        return new Promise((resolve, reject) => {
            const filename = `tts_${Date.now()}.mp3`;
            const filepath = path.join(__dirname, '..', 'temp', filename);
            
            // Ensure temp directory exists
            const tempDir = path.dirname(filepath);
            if (!fs.existsSync(tempDir)) {
                fs.mkdirSync(tempDir, { recursive: true });
            }

            gtts.save(filepath, text, () => {
                if (fs.existsSync(filepath)) {
                    resolve(filepath);
                } else {
                    reject(new Error('Failed to create TTS file'));
                }
            });
        });
    }

    // Play TTS message
    async playTTS(guildId, text, priority = false) {
        try {
            const ttsPath = await this.createTTS(text);
            
            const track = {
                type: 'file',
                path: ttsPath,
                title: `TTS: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`,
                duration: Math.ceil(text.length / 10), // Rough estimate
                isTTS: true
            };

            if (priority) {
                // Add to front of queue
                const queue = this.getQueue(guildId);
                queue.unshift(track);
            } else {
                this.addToQueue(guildId, track);
            }

            // If nothing is playing, start playing
            const player = this.getPlayer(guildId);
            if (player && player.state.status === AudioPlayerStatus.Idle) {
                await this.playNext(guildId);
            }

            // Clean up TTS file after 60 seconds
            setTimeout(() => {
                if (fs.existsSync(ttsPath)) {
                    fs.unlinkSync(ttsPath);
                }
            }, 60000);

            return track;
        } catch (error) {
            console.error('❌ Error playing TTS:', error);
            throw error;
        }
    }

    // Play wolf sound effects
    async playWolfSound(guildId, soundType) {
        const soundsDir = path.join(__dirname, '..', 'sounds');
        let soundFile;

        switch (soundType) {
            case 'howl':
                soundFile = 'wolf_howl.mp3';
                break;
            case 'growl':
                soundFile = 'wolf_growl.mp3';
                break;
            case 'bark':
                soundFile = 'wolf_bark.mp3';
                break;
            default:
                soundFile = 'wolf_howl.mp3';
        }

        const soundPath = path.join(soundsDir, soundFile);
        
        // For now, use TTS to create wolf sounds if files don't exist
        if (!fs.existsSync(soundPath)) {
            const wolfSounds = {
                'howl': 'Awoooooooo! The mystical wolf clan celebrates!',
                'growl': 'Grrrr... The pack protects its territory.',
                'bark': 'Woof! The wolf clan acknowledges you!'
            };
            
            return this.playTTS(guildId, wolfSounds[soundType] || wolfSounds['howl'], true);
        }

        const track = {
            type: 'file',
            path: soundPath,
            title: `🐺 Wolf ${soundType.charAt(0).toUpperCase() + soundType.slice(1)}`,
            duration: 3,
            isWolfSound: true
        };

        // Wolf sounds get priority
        const queue = this.getQueue(guildId);
        queue.unshift(track);

        const player = this.getPlayer(guildId);
        if (player && player.state.status === AudioPlayerStatus.Idle) {
            await this.playNext(guildId);
        }

        return track;
    }

    // Skip current track
    skip(guildId) {
        const player = this.getPlayer(guildId);
        if (player) {
            player.stop();
            return true;
        }
        return false;
    }

    // Pause playback
    pause(guildId) {
        const player = this.getPlayer(guildId);
        if (player) {
            player.pause();
            return true;
        }
        return false;
    }

    // Resume playback
    resume(guildId) {
        const player = this.getPlayer(guildId);
        if (player) {
            player.unpause();
            return true;
        }
        return false;
    }

    // Get current track info
    getCurrentTrack(guildId) {
        return this.currentTrack.get(guildId);
    }

    // Get player status
    getStatus(guildId) {
        const player = this.getPlayer(guildId);
        return player ? player.state.status : 'disconnected';
    }
}

module.exports = VoiceManager;
