// Simple test to verify bot dependencies and structure
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

console.log('🧪 Testing FloofBot dependencies...');

// Test 1: Discord.js import
try {
    console.log('✅ Discord.js imported successfully');
    console.log(`   Version: discord.js v${require('discord.js').version}`);
} catch (error) {
    console.error('❌ Discord.js import failed:', error.message);
    process.exit(1);
}

// Test 2: Environment config
try {
    require('dotenv').config();
    console.log('✅ dotenv loaded successfully');
} catch (error) {
    console.error('❌ dotenv loading failed:', error.message);
    process.exit(1);
}

// Test 3: EmbedBuilder functionality
try {
    const testEmbed = new EmbedBuilder()
        .setColor(0x7c4dff)
        .setTitle('🧪 Test Embed')
        .setDescription('This is a test embed to verify EmbedBuilder functionality')
        .addFields([
            { name: 'Test Field', value: 'Test Value', inline: true }
        ])
        .setTimestamp();
    
    console.log('✅ EmbedBuilder working correctly');
    console.log('   Sample embed created with title:', testEmbed.data.title);
} catch (error) {
    console.error('❌ EmbedBuilder test failed:', error.message);
    process.exit(1);
}

// Test 4: Client initialization (without login)
try {
    const testClient = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMembers,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent
        ]
    });
    
    console.log('✅ Discord Client initialized successfully');
    console.log('   Intents configured correctly');
} catch (error) {
    console.error('❌ Client initialization failed:', error.message);
    process.exit(1);
}

console.log('\n🎉 All tests passed! FloofBot is ready for configuration.');
console.log('\n📋 Next steps:');
console.log('   1. Create a Discord application at https://discord.com/developers/applications');
console.log('   2. Get your bot token and add it to the .env file');
console.log('   3. Get your welcome channel ID and add it to the .env file');
console.log('   4. Invite the bot to your server with proper permissions');
console.log('   5. Run: npm start');

console.log('\n🔧 Configuration files:');
console.log('   - Edit .env for bot token and channel ID');
console.log('   - Check README.md for detailed setup instructions');
console.log('   - Modify bot.js CONFIG section for customization');
