# 🐾✨ Wolf Clan Family Server Bot

A Discord bot that welcomes new members with beautiful rainbow-themed embed messages, featuring stunning rainbow paw print patterns and Wolf Clan Family branding.

## Features

- 🐾 **Mystical Glow Frames**: User avatars are wrapped in beautiful teal/cyan mystical glow effects
- 🌟 **Rainbow Paw Welcome**: Sends themed welcome messages with rainbow colors when new members join
- 👋 **Goodbye Messages**: Notifies when pack members leave the server
- ✨ **Dynamic Colors**: Each welcome message uses a random rainbow color from the gradient palette
- 🎨 **Custom Image Processing**: Real-time generation of mystical avatar frames with Canvas
- 🤖 **Basic Commands**: Includes ping, membercount, serverinfo, testglow, and help commands
- 🌈 **Rainbow Paw Theme**: Beautiful rainbow gradient styling inspired by your paw print background

## Setup Instructions

### 1. Create a Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name (e.g., "FloofBot")
3. Go to the "Bot" section
4. Click "Add Bot"
5. Copy the bot token and save it securely

### 2. Configure Bot Permissions

In the Discord Developer Portal:
1. Go to the "Bot" section
2. Enable these Privileged Gateway Intents:
   - ✅ Server Members Intent
   - ✅ Message Content Intent
3. Go to the "OAuth2" → "URL Generator" section
4. Select scopes: `bot`
5. Select bot permissions:
   - ✅ Send Messages
   - ✅ Use Slash Commands
   - ✅ Embed Links
   - ✅ Read Message History
   - ✅ View Channels
   - ✅ Use External Emojis

### 3. Invite Bot to Your Server

1. Copy the generated URL from the OAuth2 section
2. Open the URL in your browser
3. Select your server and authorize the bot

### 4. Configure the Bot

1. Open `.env` file in this directory
2. Replace `your_bot_token_here` with your actual bot token
3. Replace `your_welcome_channel_id_here` with your welcome channel ID

**To get a channel ID:**
- Enable Developer Mode in Discord (User Settings → Advanced → Developer Mode)
- Right-click on your welcome channel and select "Copy ID"

### 5. Run the Bot

```bash
# Install dependencies (if not already done)
npm install

# Start the bot
node bot.js
```

## Commands

- `!ping` - Check bot latency
- `!membercount` - Show server member count  
- `!serverinfo` - Display server information
- `!testglow` - Test the mystical glow frame effect on your avatar
- `!help` - Show available commands

## Customization

You can customize the bot by modifying the `CONFIG` object in `bot.js`:

```javascript
const CONFIG = {
    welcomeChannelId: process.env.WELCOME_CHANNEL_ID,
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
```

## Mystical Glow Frame Feature

The bot now creates stunning mystical glow frames around user profile pictures, inspired by the magical teal wolf spirit you shared:

- 🌌 **Mystical Teal Glow**: Multi-layered radial gradient effect with teal/cyan colors
- ✨ **Sparkle Effects**: Subtle sparkle particles around the frame
- 🔮 **Circular Mystical Border**: Glowing circular frame with inner and outer borders
- 🎨 **Real-time Processing**: Images are generated on-demand using Canvas
- 🐺 **Wolf Spirit Theme**: Matches the mystical wolf aesthetic from your image

### How it works:
1. When a new member joins, their avatar is downloaded
2. A mystical teal glow frame is generated around their profile picture
3. Multiple glow layers create depth and mystical atmosphere
4. Sparkle effects add magical enhancement
5. The framed avatar appears as the thumbnail in the welcome message

Use `!testglow` to see the effect on your own avatar!

## Rainbow Paw Theme Features

- ✅ Rainbow gradient color scheme inspired by your paw print background
- ✅ Dynamic welcome messages with random rainbow colors for each new member
- ✅ Paw print and sparkle emoji integration throughout
- ✅ "Pack Member #" with Wolf Clan Family branding
- ✅ Beautiful rainbow gradient banner in welcome messages
- ✅ Wolf Clan Family Server identity and messaging
- ✅ Professional embed formatting with rainbow paw print aesthetics

## Troubleshooting

**Bot doesn't respond:**
- Check if the bot token is correct in `.env`
- Ensure the bot has proper permissions in your server
- Verify that Privileged Gateway Intents are enabled

**Welcome messages not working:**
- Check if the welcome channel ID is correct
- Ensure the bot can send messages in that channel
- Verify Server Members Intent is enabled

**Permission errors:**
- Make sure the bot role is above other roles it needs to interact with
- Check channel-specific permissions for the bot

## Running 24/7

For production deployment, consider using:
- **PM2**: `npm install -g pm2` then `pm2 start bot.js`
- **Docker**: Create a container for easy deployment
- **Cloud hosting**: Heroku, Railway, or similar platforms

## Support

If you need help setting up the bot, check the Discord.js documentation or create an issue in this repository.

---

Made with ❤️ for the Wolf Clan Family OS community
