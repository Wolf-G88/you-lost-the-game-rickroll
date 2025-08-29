const { Client, GatewayIntentBits, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { createGlowFrame, createDiscordAttachment } = require('./utils/imageUtils');
const SimpleDatabase = require('./utils/database');
const AutoModeration = require('./utils/autoMod');
const EmailNotifier = require('./utils/emailNotifier');
require('dotenv').config();

// Initialize database, auto-moderation, and email notifications
const db = new SimpleDatabase();
const autoMod = new AutoModeration();
const emailNotifier = new EmailNotifier();

// Cleanup auto-mod data every hour
setInterval(() => {
    autoMod.cleanup();
    console.log('🧹 Auto-moderation data cleaned up');
}, 3600000);

// Create a new client instance with necessary intents
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// Bot configuration
const CONFIG = {
    welcomeChannelId: process.env.WELCOME_CHANNEL_ID || 'your-welcome-channel-id',
    botName: 'Wolf Clan Family Server',
    embedColor: 0x00ffff, // Cyan from the rainbow paw print pattern
    secondaryColor: 0x9370db, // Medium purple for gradient effect
    rainbowColors: [
        0xff0080, // Hot pink/magenta
        0x8000ff, // Purple 
        0x0080ff, // Blue
        0x00ffff, // Cyan
        0x00ff80, // Spring green
        0x80ff00  // Lime green
    ],
    footerText: '🐾 Wolf Clan Family Server',
    wolfEmoji: '🐺',
    pawEmoji: '🐾',
    sparkleEmoji: '✨'
};

// Event when the bot is ready
client.once('clientReady', async () => {
    console.log(`${CONFIG.sparkleEmoji} ${CONFIG.botName} is online and ready!`);
    console.log(`${CONFIG.wolfEmoji} Logged in as ${client.user.tag}`);
    console.log(`🌐 Protecting ${client.guilds.cache.size} servers`);
    
    // Set rainbow wolf-themed bot status (using correct ActivityType)
    client.user.setActivity('over the Wolf Clan Family', { type: 3 }); // 3 = WATCHING
    
    // Send online notification email
    await emailNotifier.notifyBotOnline();
});

// Event when a new member joins the guild
client.on('guildMemberAdd', async (member) => {
    try {
        // Get the welcome channel
        const welcomeChannel = member.guild.channels.cache.get(CONFIG.welcomeChannelId);
        
        if (!welcomeChannel) {
            console.warn(`⚠️ Welcome channel not found! Channel ID: ${CONFIG.welcomeChannelId}`);
            return;
        }

        // Get member count
        const memberCount = member.guild.memberCount;
        
        // Get a random rainbow color for variety
        const randomColor = CONFIG.rainbowColors[Math.floor(Math.random() * CONFIG.rainbowColors.length)];
        
        // Generate mystical glow frame around user's avatar
        console.log(`🎨 Creating mystical glow frame for ${member.user.tag}...`);
        const avatarUrl = member.user.displayAvatarURL({ format: 'png', dynamic: true, size: 256 });
        const glowFrameBuffer = await createGlowFrame(avatarUrl, 256);
        const glowAttachment = new AttachmentBuilder(glowFrameBuffer, { name: 'mystical-avatar.png' });
        
        // Create the embed with rainbow paw print theme
        const welcomeEmbed = new EmbedBuilder()
            .setColor(randomColor)
            .setTitle(`${CONFIG.pawEmoji}${CONFIG.sparkleEmoji} Welcome to the Wolf Clan Family! ${CONFIG.sparkleEmoji}${CONFIG.pawEmoji}`)
            .setDescription(`**${member.user.username}** just joined the pack!\n${CONFIG.sparkleEmoji} *The mystical wolf clan embraces you...* ${CONFIG.sparkleEmoji}`)
            .setThumbnail('attachment://mystical-avatar.png')
            .addFields([
                {
                    name: `${CONFIG.pawEmoji} Pack Member`,
                    value: `#${memberCount}`,
                    inline: true
                },
                {
                    name: '📅 Account Created',
                    value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
                    inline: true
                },
                {
                    name: '🎭 User ID',
                    value: member.user.id,
                    inline: true
                }
            ])
            .setTimestamp()
            .setFooter({ 
                text: CONFIG.footerText,
                iconURL: client.user.displayAvatarURL()
            });

        // Rainbow paw print gradient background effect
        welcomeEmbed.setImage('https://via.placeholder.com/500x120/ff0080/00ffff?text=🐾✨+WOLF+CLAN+FAMILY+✨🐾');

        // Send the welcome message with mystical glow frame
        await welcomeChannel.send({ 
            content: `${CONFIG.pawEmoji}${CONFIG.sparkleEmoji} Welcome to the Wolf Clan Family, ${member}! ${CONFIG.sparkleEmoji}${CONFIG.pawEmoji}`,
            embeds: [welcomeEmbed],
            files: [glowAttachment]
        });

        console.log(`✅ Welcome message sent for ${member.user.tag} (${member.user.id})`);

    } catch (error) {
        console.error('❌ Error sending welcome message:', error);
    }
});

// Event when a member leaves the guild
client.on('guildMemberRemove', async (member) => {
    try {
        const welcomeChannel = member.guild.channels.cache.get(CONFIG.welcomeChannelId);
        
        if (!welcomeChannel) return;

        const memberCount = member.guild.memberCount;
        
        const goodbyeEmbed = new EmbedBuilder()
            .setColor(0xff4444) // Red color for goodbye
            .setTitle('👋 Goodbye!')
            .setDescription(`**${member.user.username}** has left the server`)
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 128 }))
            .addFields([
                {
                    name: '📊 Members Left',
                    value: `${memberCount} members`,
                    inline: true
                },
                {
                    name: '⏰ Time in Server',
                    value: member.joinedAt ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'Unknown',
                    inline: true
                }
            ])
            .setTimestamp()
            .setFooter({ 
                text: CONFIG.footerText,
                iconURL: client.user.displayAvatarURL()
            });

        await welcomeChannel.send({ embeds: [goodbyeEmbed] });

        console.log(`📤 Goodbye message sent for ${member.user.tag}`);

    } catch (error) {
        console.error('❌ Error sending goodbye message:', error);
    }
});

// XP System and Auto-Moderation - Track all messages
client.on('messageCreate', async (message) => {
    // Ignore bot messages
    if (message.author.bot) return;
    
    // Check if it's a guild message (not DM)
    if (message.guild) {
        // Auto-moderation check (only for non-admin users)
        if (!message.member.permissions.has('Administrator') && !message.content.startsWith('!')) {
            try {
                const modResult = autoMod.checkMessage(message);
                
                if (modResult.hasViolations) {
                    const userWarnings = autoMod.getUserWarnings(modResult.userId);
                    const action = autoMod.getSuggestedAction(modResult.violations, userWarnings);
                    
                    console.log(`🚨 Auto-mod violation by ${message.author.tag}: ${modResult.violations.map(v => v.type).join(', ')}`);
                    
                    // Take action based on severity
                    switch (action) {
                        case 'delete':
                            await message.delete();
                            const deleteEmbed = new EmbedBuilder()
                                .setColor(0xff9900)
                                .setTitle('⚠️ Message Deleted - Auto-Moderation')
                                .setDescription(`${message.author}, your message was automatically deleted.`)
                                .addFields([
                                    { name: 'Violations', value: modResult.violations.map(v => `• ${v.type}: ${v.details}`).join('\n'), inline: false },
                                    { name: 'Action', value: 'Message deleted', inline: true }
                                ])
                                .setFooter({ text: `${CONFIG.footerText} • Auto-Moderation System` });
                                
                            const deleteMsg = await message.channel.send({ embeds: [deleteEmbed] });
                            setTimeout(() => deleteMsg.delete().catch(() => {}), 10000);
                            break;
                            
                        case 'warn':
                            await message.delete();
                            const warnings = autoMod.addWarning(modResult.userId);
                            const warnEmbed = new EmbedBuilder()
                                .setColor(0xff4444)
                                .setTitle('🚨 Warning - Auto-Moderation')
                                .setDescription(`${message.author}, you have been warned for violating server rules.`)
                                .addFields([
                                    { name: 'Violations', value: modResult.violations.map(v => `• ${v.type}: ${v.details}`).join('\n'), inline: false },
                                    { name: 'Warning Count', value: `${warnings}/${autoMod.maxWarnings}`, inline: true },
                                    { name: 'Action', value: 'Message deleted + Warning', inline: true }
                                ])
                                .setFooter({ text: `${CONFIG.footerText} • Auto-Moderation System` });
                                
                            const warnMsg = await message.channel.send({ embeds: [warnEmbed] });
                            setTimeout(() => warnMsg.delete().catch(() => {}), 15000);
                            break;
                            
                        case 'timeout':
                            await message.delete();
                            try {
                                await message.member.timeout(10 * 60 * 1000, 'Auto-moderation: Multiple violations'); // 10 minutes
                                const timeoutEmbed = new EmbedBuilder()
                                    .setColor(0xff0000)
                                    .setTitle('🚫 Timeout - Auto-Moderation')
                                    .setDescription(`${message.author}, you have been timed out for 10 minutes due to repeated violations.`)
                                    .addFields([
                                        { name: 'Violations', value: modResult.violations.map(v => `• ${v.type}: ${v.details}`).join('\n'), inline: false },
                                        { name: 'Action', value: 'Message deleted + 10 minute timeout', inline: true }
                                    ])
                                    .setFooter({ text: `${CONFIG.footerText} • Auto-Moderation System` });
                                    
                                message.channel.send({ embeds: [timeoutEmbed] });
                            } catch (error) {
                                console.error('❌ Failed to timeout user:', error);
                            }
                            break;
                    }
                    return; // Don't process XP for rule violations
                }
            } catch (error) {
                console.error('❌ Error in auto-moderation:', error);
            }
        }
        
        // Award XP for non-command messages
        if (!message.content.startsWith('!')) {
            try {
                const result = await db.addXP(message.author.id, message.guild.id);
                
                if (result.levelUp) {
                    const levelUpEmbed = new EmbedBuilder()
                        .setColor(CONFIG.rainbowColors[Math.floor(Math.random() * CONFIG.rainbowColors.length)])
                        .setTitle(`${CONFIG.sparkleEmoji} Level Up! ${CONFIG.sparkleEmoji}`)
                        .setDescription(`**${message.author.username}** just reached **Level ${result.user.level}**!\n${CONFIG.wolfEmoji} *The mystical wolf pack recognizes your contribution!* ${CONFIG.wolfEmoji}`)
                        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
                        .addFields([
                            { name: '🆙 New Level', value: `${result.user.level}`, inline: true },
                            { name: '⭐ Total XP', value: `${result.user.xp}`, inline: true },
                            { name: '💬 Messages Sent', value: `${result.user.messages}`, inline: true }
                        ])
                        .setFooter({ text: CONFIG.footerText });
                        
                    message.reply({ embeds: [levelUpEmbed] });
                    console.log(`🆙 ${message.author.tag} leveled up to level ${result.user.level}!`);
                }
            } catch (error) {
                console.error('❌ Error processing XP gain:', error);
            }
        }
    }

    // Simple command prefix
    const prefix = '!';
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();
    
    // Debug logging
    console.log(`📝 Command received: '${command}' from ${message.author.tag} in #${message.channel.name}`);
    console.log(`🔑 Bot permissions in this channel:`, message.channel.permissionsFor(client.user)?.toArray());
    
    // Check if bot has basic permissions
    const botPermissions = message.channel.permissionsFor(client.user);
    if (!botPermissions?.has('SendMessages')) {
        console.error('❌ Missing SendMessages permission!');
        return;
    }

    // Basic commands
    switch (command) {
        case 'ping':
            const sent = await message.reply('🏓 Pinging...');
            sent.edit(`🏓 Pong! Latency is ${sent.createdTimestamp - message.createdTimestamp}ms. API Latency is ${Math.round(client.ws.ping)}ms`);
            break;

        case 'membercount':
            message.reply(`👥 This server has **${message.guild.memberCount}** members!`);
            break;

        case 'serverinfo':
            const serverEmbed = new EmbedBuilder()
                .setColor(CONFIG.embedColor)
                .setTitle(`📊 ${message.guild.name} Server Info`)
                .setThumbnail(message.guild.iconURL({ dynamic: true }))
                .addFields([
                    { name: '👥 Members', value: `${message.guild.memberCount}`, inline: true },
                    { name: '📅 Created', value: `<t:${Math.floor(message.guild.createdTimestamp / 1000)}:F>`, inline: true },
                    { name: '👑 Owner', value: `<@${message.guild.ownerId}>`, inline: true },
                    { name: '🌐 Region', value: message.guild.preferredLocale, inline: true },
                    { name: '🔒 Verification Level', value: message.guild.verificationLevel.toString(), inline: true },
                    { name: '📋 Channels', value: `${message.guild.channels.cache.size}`, inline: true }
                ])
                .setTimestamp();

            message.reply({ embeds: [serverEmbed] });
            break;

        case 'testglow':
            try {
                console.log(`🎨 Testing mystical glow frame for ${message.author.tag}...`);
                const avatarUrl = message.author.displayAvatarURL({ format: 'png', dynamic: true, size: 256 });
                const glowFrameBuffer = await createGlowFrame(avatarUrl, 256);
                const glowAttachment = new AttachmentBuilder(glowFrameBuffer, { name: 'test-mystical-avatar.png' });
                
                const testEmbed = new EmbedBuilder()
                    .setColor(0x00ffff)
                    .setTitle(`${CONFIG.sparkleEmoji} Mystical Glow Frame Test ${CONFIG.sparkleEmoji}`)
                    .setDescription(`Here's your avatar with the mystical teal glow frame!`)
                    .setThumbnail('attachment://test-mystical-avatar.png')
                    .setFooter({ text: CONFIG.footerText });
                
                await message.reply({ 
                    embeds: [testEmbed],
                    files: [glowAttachment]
                });
                
                console.log(`✅ Test glow frame sent for ${message.author.tag}`);
            } catch (error) {
                console.error('❌ Error creating test glow frame:', error);
                try {
                    await message.reply('❌ Sorry, there was an error creating the glow frame test.');
                } catch (replyError) {
                    console.error('❌ Failed to send error message - missing permissions:', replyError.message);
                }
            }
            break;

        case 'permissions':
        case 'perms':
            const perms = message.channel.permissionsFor(client.user);
            const permsList = perms ? perms.toArray().join(', ') : 'No permissions found';
            
            const permsEmbed = new EmbedBuilder()
                .setColor(CONFIG.embedColor)
                .setTitle('🔑 Bot Permissions Diagnostic')
                .addFields([
                    { name: '📋 All Permissions', value: permsList || 'None', inline: false },
                    { name: '✅ Send Messages', value: perms?.has('SendMessages') ? 'Yes' : 'No', inline: true },
                    { name: '🔗 Embed Links', value: perms?.has('EmbedLinks') ? 'Yes' : 'No', inline: true },
                    { name: '📎 Attach Files', value: perms?.has('AttachFiles') ? 'Yes' : 'No', inline: true },
                    { name: '📜 Read Message History', value: perms?.has('ReadMessageHistory') ? 'Yes' : 'No', inline: true },
                    { name: '👀 View Channel', value: perms?.has('ViewChannel') ? 'Yes' : 'No', inline: true },
                    { name: '🎭 Use External Emojis', value: perms?.has('UseExternalEmojis') ? 'Yes' : 'No', inline: true }
                ])
                .setFooter({ text: `Channel: #${message.channel.name}` });
                
            console.log('🔍 Permissions check requested by', message.author.tag);
            message.reply({ embeds: [permsEmbed] });
            break;
            
        // Moderation Commands
        case 'kick':
            if (!message.member.permissions.has('KickMembers')) {
                return message.reply('❌ You need the "Kick Members" permission to use this command!');
            }
            if (!message.guild.members.me.permissions.has('KickMembers')) {
                return message.reply('❌ I need the "Kick Members" permission to do this!');
            }
            
            const kickUser = message.mentions.users.first();
            if (!kickUser) {
                return message.reply('❌ Please mention a user to kick! Usage: `!kick @user [reason]`');
            }
            
            const kickMember = message.guild.members.cache.get(kickUser.id);
            if (!kickMember) {
                return message.reply('❌ User not found in this server!');
            }
            
            if (kickMember.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ You cannot kick someone with equal or higher roles!');
            }
            
            const kickReason = args.slice(1).join(' ') || 'No reason provided';
            
            try {
                await kickMember.kick(kickReason);
                
                const kickEmbed = new EmbedBuilder()
                    .setColor(0xff9900)
                    .setTitle('🦶 Member Kicked')
                    .addFields([
                        { name: 'User', value: `${kickUser.tag} (${kickUser.id})`, inline: true },
                        { name: 'Moderator', value: message.author.tag, inline: true },
                        { name: 'Reason', value: kickReason, inline: false }
                    ])
                    .setTimestamp()
                    .setFooter({ text: CONFIG.footerText });
                    
                message.reply({ embeds: [kickEmbed] });
                console.log(`🦶 ${kickUser.tag} kicked by ${message.author.tag} for: ${kickReason}`);
            } catch (error) {
                console.error('❌ Error kicking user:', error);
                message.reply('❌ Failed to kick the user. They may have higher permissions than me.');
            }
            break;
            
        case 'ban':
            if (!message.member.permissions.has('BanMembers')) {
                return message.reply('❌ You need the "Ban Members" permission to use this command!');
            }
            if (!message.guild.members.me.permissions.has('BanMembers')) {
                return message.reply('❌ I need the "Ban Members" permission to do this!');
            }
            
            const banUser = message.mentions.users.first();
            if (!banUser) {
                return message.reply('❌ Please mention a user to ban! Usage: `!ban @user [reason]`');
            }
            
            const banMember = message.guild.members.cache.get(banUser.id);
            if (banMember && banMember.roles.highest.position >= message.member.roles.highest.position) {
                return message.reply('❌ You cannot ban someone with equal or higher roles!');
            }
            
            const banReason = args.slice(1).join(' ') || 'No reason provided';
            
            try {
                await message.guild.members.ban(banUser, { reason: banReason });
                
                const banEmbed = new EmbedBuilder()
                    .setColor(0xff0000)
                    .setTitle('🔨 Member Banned')
                    .addFields([
                        { name: 'User', value: `${banUser.tag} (${banUser.id})`, inline: true },
                        { name: 'Moderator', value: message.author.tag, inline: true },
                        { name: 'Reason', value: banReason, inline: false }
                    ])
                    .setTimestamp()
                    .setFooter({ text: CONFIG.footerText });
                    
                message.reply({ embeds: [banEmbed] });
                console.log(`🔨 ${banUser.tag} banned by ${message.author.tag} for: ${banReason}`);
            } catch (error) {
                console.error('❌ Error banning user:', error);
                message.reply('❌ Failed to ban the user. They may have higher permissions than me.');
            }
            break;
            
        case 'purge':
        case 'clear':
            if (!message.member.permissions.has('ManageMessages')) {
                return message.reply('❌ You need the "Manage Messages" permission to use this command!');
            }
            if (!message.guild.members.me.permissions.has('ManageMessages')) {
                return message.reply('❌ I need the "Manage Messages" permission to do this!');
            }
            
            const amount = parseInt(args[0]);
            if (isNaN(amount) || amount < 1 || amount > 100) {
                return message.reply('❌ Please specify a number between 1 and 100! Usage: `!purge <number>`');
            }
            
            try {
                const deleted = await message.channel.bulkDelete(amount + 1, true);
                const purgeEmbed = new EmbedBuilder()
                    .setColor(0x00ff00)
                    .setTitle('🧹 Messages Purged')
                    .setDescription(`Successfully deleted ${deleted.size - 1} messages!`)
                    .setFooter({ text: `Requested by ${message.author.tag}` });
                    
                const reply = await message.channel.send({ embeds: [purgeEmbed] });
                setTimeout(() => reply.delete().catch(() => {}), 5000);
                
                console.log(`🧹 ${deleted.size - 1} messages purged by ${message.author.tag}`);
            } catch (error) {
                console.error('❌ Error purging messages:', error);
                message.reply('❌ Failed to purge messages. Messages might be too old (older than 14 days).');
            }
            break;
            
        case 'userinfo':
        case 'whois':
            const targetUser = message.mentions.users.first() || message.author;
            const targetMember = message.guild.members.cache.get(targetUser.id);
            
            if (!targetMember) {
                return message.reply('❌ User not found in this server!');
            }
            
            const userInfoEmbed = new EmbedBuilder()
                .setColor(CONFIG.embedColor)
                .setTitle(`🐺 User Information - ${targetUser.tag}`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .addFields([
                    { name: '👤 Username', value: targetUser.username, inline: true },
                    { name: '🏷️ Discriminator', value: `#${targetUser.discriminator}`, inline: true },
                    { name: '🆔 User ID', value: targetUser.id, inline: true },
                    { name: '📅 Account Created', value: `<t:${Math.floor(targetUser.createdTimestamp / 1000)}:F>`, inline: true },
                    { name: '📥 Joined Server', value: targetMember.joinedAt ? `<t:${Math.floor(targetMember.joinedTimestamp / 1000)}:F>` : 'Unknown', inline: true },
                    { name: '🎭 Roles', value: targetMember.roles.cache.filter(role => role.id !== message.guild.id).map(role => role.toString()).join(' ') || 'No roles', inline: false },
                    { name: '🏆 Highest Role', value: targetMember.roles.highest.toString(), inline: true },
                    { name: '📱 Status', value: targetMember.presence?.status || 'Offline', inline: true }
                ])
                .setTimestamp()
                .setFooter({ text: CONFIG.footerText });
                
            message.reply({ embeds: [userInfoEmbed] });
            break;
            
        case 'avatar':
            const avatarUser = message.mentions.users.first() || message.author;
            const avatarEmbed = new EmbedBuilder()
                .setColor(CONFIG.embedColor)
                .setTitle(`${CONFIG.sparkleEmoji} ${avatarUser.username}'s Avatar ${CONFIG.sparkleEmoji}`)
                .setImage(avatarUser.displayAvatarURL({ dynamic: true, size: 512 }))
                .setFooter({ text: CONFIG.footerText });
                
            message.reply({ embeds: [avatarEmbed] });
            break;
            
        // Leveling System Commands
        case 'rank':
        case 'level':
            const rankUser = message.mentions.users.first() || message.author;
            const userData = db.getUser(rankUser.id, message.guild.id);
            
            const xpToNext = Math.pow((userData.level * 10), 2) - userData.xp;
            const progress = Math.min(100, Math.max(0, (userData.xp - Math.pow(((userData.level - 1) * 10), 2)) / (Math.pow((userData.level * 10), 2) - Math.pow(((userData.level - 1) * 10), 2)) * 100));
            
            const rankEmbed = new EmbedBuilder()
                .setColor(CONFIG.rainbowColors[Math.floor(Math.random() * CONFIG.rainbowColors.length)])
                .setTitle(`${CONFIG.wolfEmoji} ${rankUser.username}'s Pack Status ${CONFIG.wolfEmoji}`)
                .setThumbnail(rankUser.displayAvatarURL({ dynamic: true }))
                .addFields([
                    { name: '🏆 Level', value: `${userData.level}`, inline: true },
                    { name: '⭐ Total XP', value: `${userData.xp}`, inline: true },
                    { name: '💬 Messages', value: `${userData.messages}`, inline: true },
                    { name: '📈 Progress', value: `${Math.round(progress)}%`, inline: true },
                    { name: '🎯 XP to Next Level', value: `${Math.max(0, xpToNext)}`, inline: true },
                    { name: '📅 Since', value: userData.lastXpGain ? `<t:${Math.floor(userData.lastXpGain / 1000)}:R>` : 'No activity yet', inline: true }
                ])
                .setFooter({ text: `${CONFIG.footerText} • Keep chatting to gain more XP!` });
                
            message.reply({ embeds: [rankEmbed] });
            break;
            
        case 'leaderboard':
        case 'lb':
        case 'top':
            const topUsers = db.getTopUsers(message.guild.id, 10);
            
            if (topUsers.length === 0) {
                return message.reply('📊 No users found in the leaderboard yet! Start chatting to gain XP!');
            }
            
            let leaderboardText = '';
            for (let i = 0; i < topUsers.length; i++) {
                const user = topUsers[i];
                const discordUser = await client.users.fetch(user.id).catch(() => null);
                const username = discordUser ? discordUser.username : `Unknown User (${user.id})`;
                
                const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**${i + 1}.**`;
                leaderboardText += `${medal} **${username}** - Level ${user.level} (${user.xp} XP)\n`;
            }
            
            const leaderboardEmbed = new EmbedBuilder()
                .setColor(CONFIG.embedColor)
                .setTitle(`${CONFIG.wolfEmoji} Wolf Pack Leaderboard ${CONFIG.wolfEmoji}`)
                .setDescription(leaderboardText)
                .setFooter({ text: `${CONFIG.footerText} • Top ${topUsers.length} pack members` });
                
            message.reply({ embeds: [leaderboardEmbed] });
            break;
            
        // Birthday System Commands
        case 'birthday':
        case 'bday':
            const subCommand = args[0];
            
            switch (subCommand) {
                case 'set':
                    const dateInput = args.slice(1).join(' ');
                    if (!dateInput) {
                        return message.reply('❌ Please provide a date! Usage: `!birthday set MM-DD-YYYY` or `!birthday set MM/DD/YYYY`');
                    }
                    
                    // Parse various date formats
                    let birthday;
                    const formats = [dateInput.replace(/\//g, '-'), dateInput.replace(/-/g, '/')];
                    
                    for (const format of formats) {
                        birthday = new Date(format);
                        if (!isNaN(birthday.getTime())) break;
                    }
                    
                    if (!birthday || isNaN(birthday.getTime())) {
                        return message.reply('❌ Invalid date format! Please use MM-DD-YYYY or MM/DD/YYYY format.');
                    }
                    
                    db.setBirthday(message.author.id, birthday.toISOString());
                    
                    const setBdayEmbed = new EmbedBuilder()
                        .setColor(CONFIG.rainbowColors[Math.floor(Math.random() * CONFIG.rainbowColors.length)])
                        .setTitle(`${CONFIG.sparkleEmoji} Birthday Set! ${CONFIG.sparkleEmoji}`)
                        .setDescription(`Your birthday has been set to **${birthday.toLocaleDateString()}**!\n${CONFIG.wolfEmoji} *The pack will celebrate with you!* ${CONFIG.wolfEmoji}`)
                        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
                        .setFooter({ text: CONFIG.footerText });
                        
                    message.reply({ embeds: [setBdayEmbed] });
                    break;
                    
                case 'check':
                    const checkUser = message.mentions.users.first() || message.author;
                    const userBirthday = db.getBirthday(checkUser.id);
                    
                    if (!userBirthday) {
                        return message.reply(`${checkUser.id === message.author.id ? 'You haven\'t' : `${checkUser.username} hasn\'t`} set a birthday yet! Use \`!birthday set MM-DD-YYYY\` to set one.`);
                    }
                    
                    const birthdayDate = new Date(userBirthday);
                    const checkBdayEmbed = new EmbedBuilder()
                        .setColor(CONFIG.embedColor)
                        .setTitle(`🎉 ${checkUser.username}'s Birthday`)
                        .setDescription(`Birthday: **${birthdayDate.toLocaleDateString()}**`)
                        .setThumbnail(checkUser.displayAvatarURL({ dynamic: true }))
                        .setFooter({ text: CONFIG.footerText });
                        
                    message.reply({ embeds: [checkBdayEmbed] });
                    break;
                    
                default:
                    message.reply('🎂 **Birthday Commands:**\n`!birthday set MM-DD-YYYY` - Set your birthday\n`!birthday check [@user]` - Check someone\'s birthday');
                    break;
            }
            break;
            
        // Custom Commands System
        case 'customcommand':
        case 'cc':
            if (!message.member.permissions.has('ManageMessages')) {
                return message.reply('❌ You need "Manage Messages" permission to manage custom commands!');
            }
            
            const ccSubCommand = args[0];
            const ccName = args[1];
            
            switch (ccSubCommand) {
                case 'add':
                case 'create':
                    if (!ccName) {
                        return message.reply('❌ Please provide a command name! Usage: `!cc add <name> <response>`');
                    }
                    
                    const ccResponse = args.slice(2).join(' ');
                    if (!ccResponse) {
                        return message.reply('❌ Please provide a response! Usage: `!cc add <name> <response>`');
                    }
                    
                    db.setCustomCommand(message.guild.id, ccName.toLowerCase(), ccResponse);
                    
                    const addCcEmbed = new EmbedBuilder()
                        .setColor(0x00ff00)
                        .setTitle('✅ Custom Command Added')
                        .addFields([
                            { name: 'Command', value: `!${ccName.toLowerCase()}`, inline: true },
                            { name: 'Response', value: ccResponse.length > 100 ? ccResponse.substring(0, 100) + '...' : ccResponse, inline: false }
                        ])
                        .setFooter({ text: CONFIG.footerText });
                        
                    message.reply({ embeds: [addCcEmbed] });
                    break;
                    
                case 'remove':
                case 'delete':
                    if (!ccName) {
                        return message.reply('❌ Please provide a command name! Usage: `!cc remove <name>`');
                    }
                    
                    const deleted = db.deleteCustomCommand(message.guild.id, ccName.toLowerCase());
                    if (deleted) {
                        message.reply(`✅ Custom command \`!${ccName.toLowerCase()}\` has been deleted.`);
                    } else {
                        message.reply(`❌ Custom command \`!${ccName.toLowerCase()}\` not found.`);
                    }
                    break;
                    
                case 'list':
                    const customCommands = db.getCustomCommands(message.guild.id);
                    const commandNames = Object.keys(customCommands);
                    
                    if (commandNames.length === 0) {
                        return message.reply('📝 No custom commands found! Use `!cc add <name> <response>` to create one.');
                    }
                    
                    const listCcEmbed = new EmbedBuilder()
                        .setColor(CONFIG.embedColor)
                        .setTitle('📝 Custom Commands')
                        .setDescription(commandNames.map(name => `• !${name}`).join('\n'))
                        .setFooter({ text: `${CONFIG.footerText} • ${commandNames.length} custom commands` });
                        
                    message.reply({ embeds: [listCcEmbed] });
                    break;
                    
                default:
                    message.reply('🤖 **Custom Command System:**\n`!cc add <name> <response>` - Add a custom command\n`!cc remove <name>` - Remove a custom command\n`!cc list` - List all custom commands');
                    break;
            }
            break;
            
            
        case 'testemailnotify':
            if (!message.member.permissions.has('Administrator')) {
                return message.reply('❌ You need Administrator permission to test email notifications!');
            }
            
            try {
                const result = await emailNotifier.testEmailNotification();
                if (result) {
                    message.reply('✅ Test email notification sent successfully!');
                } else {
                    message.reply('❌ Failed to send test email notification. Check console for details.');
                }
            } catch (error) {
                console.error('Error sending test email:', error);
                message.reply('❌ Error sending test email notification.');
            }
            break;
            
        case 'help':
            const helpEmbed = new EmbedBuilder()
                .setColor(CONFIG.embedColor)
                .setTitle('🐺 Wolf Clan Family Bot - Complete Command List')
                .setDescription('Your ultimate server management bot with mystical wolf powers!')
                .addFields([
                    { name: '**🎮 General Commands**', value: '`!ping` - Check bot latency\n`!membercount` - Show server member count\n`!serverinfo` - Show server information\n`!userinfo [@user]` - Show user information\n`!avatar [@user]` - Show user avatar\n`!help` - Show this help message', inline: false },
                    { name: '**📊 Leveling System**', value: '`!rank [@user]` - Check your or someone\'s rank\n`!level [@user]` - Same as rank\n`!leaderboard` - Show top users (aliases: !lb, !top)', inline: false },
                    { name: '**🎂 Birthday System**', value: '`!birthday set MM-DD-YYYY` - Set your birthday\n`!birthday check [@user]` - Check someone\'s birthday', inline: false },
                    { name: '**🤖 Custom Commands (Manage Messages)**', value: '`!cc add <name> <response>` - Add custom command\n`!cc remove <name>` - Remove custom command\n`!cc list` - List all custom commands', inline: false },
                    { name: '**🎨 Special Features**', value: '`!testglow` - Test mystical glow frame on avatar\n`!permissions` - Check bot permissions\n`!testemailnotify` - Test email notifications (Admin only)', inline: false },
                    { name: '**🛡️ Moderation (Requires Permissions)**', value: '`!kick @user [reason]` - Kick a member\n`!ban @user [reason]` - Ban a member\n`!purge <number>` - Delete multiple messages', inline: false },
                    { name: '**🤖 Auto-Moderation**', value: 'Automatic detection of:\n• Spam messages\n• Bad language\n• Excessive caps/emojis\n• Discord invites\n• Mass mentions', inline: false }
                ])
                .setFooter({ text: `${CONFIG.footerText} • The ultimate MEE6 replacement!` });

            message.reply({ embeds: [helpEmbed] });
            break;
        
        // Check for custom commands (should be last in switch statement)
        default:
            const customCommand = db.getCustomCommand(message.guild.id, command);
            if (customCommand) {
                message.reply(customCommand);
            }
            break;
    }
});

// Error handling with email notifications
client.on('error', async (error) => {
    console.error('❌ Discord client error:', error);
    await emailNotifier.notifyError('Discord client error occurred', error.stack || error.message);
});

client.on('disconnect', async () => {
    console.log('🔌 Bot disconnected from Discord');
    await emailNotifier.notifyBotDisconnect('Connection lost');
});

client.on('reconnecting', () => {
    console.log('🔄 Bot reconnecting to Discord...');
});

client.on('warn', (warning) => {
    console.warn('⚠️ Discord client warning:', warning);
    // Don't send email for warnings, just log them
});


process.on('unhandledRejection', async (error) => {
    console.error('❌ Unhandled promise rejection:', error);
    console.error('Stack:', error.stack);
    await emailNotifier.notifyError('Unhandled promise rejection', error.stack || error.message);
});

process.on('uncaughtException', async (error) => {
    console.error('❌ Uncaught exception:', error);
    console.error('Stack:', error.stack);
    
    // Send crash notification
    await emailNotifier.notifyBotCrash(error);
    
    // Give time for the email to send before exiting
    setTimeout(() => {
        console.log('🚪 Exiting due to uncaught exception...');
        process.exit(1);
    }, 5000);
});

process.on('exit', (code) => {
    console.log(`🚪 Process exiting with code: ${code}`);
});

process.on('SIGINT', async () => {
    console.log('🛑 Received SIGINT (Ctrl+C), shutting down gracefully...');
    
    try {
        client.destroy();
        console.log('✅ Discord client destroyed successfully');
    } catch (error) {
        console.error('❌ Error destroying Discord client:', error);
    }
    
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('🛑 Received SIGTERM, shutting down gracefully...');
    
    try {
        client.destroy();
        console.log('✅ Discord client destroyed successfully');
    } catch (error) {
        console.error('❌ Error destroying Discord client:', error);
    }
    
    process.exit(0);
});

// Login to Discord
client.login(process.env.DISCORD_TOKEN)
    .catch(error => {
        console.error('❌ Failed to login:', error);
        process.exit(1);
    });
