const fs = require('fs').promises;
const path = require('path');

class SimpleDatabase {
    constructor(filePath = './data/database.json') {
        this.filePath = filePath;
        this.data = {
            users: {},
            guilds: {},
            birthdays: {},
            customCommands: {}
        };
        this.ensureDirectoryExists();
        this.loadData();
    }

    async ensureDirectoryExists() {
        const dir = path.dirname(this.filePath);
        try {
            await fs.mkdir(dir, { recursive: true });
        } catch (error) {
            if (error.code !== 'EEXIST') {
                console.error('❌ Error creating database directory:', error);
            }
        }
    }

    async loadData() {
        try {
            const data = await fs.readFile(this.filePath, 'utf8');
            this.data = JSON.parse(data);
        } catch (error) {
            if (error.code !== 'ENOENT') {
                console.error('❌ Error loading database:', error);
            }
            // File doesn't exist, start with empty data
            await this.saveData();
        }
    }

    async saveData() {
        try {
            await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2));
        } catch (error) {
            console.error('❌ Error saving database:', error);
        }
    }

    // User XP System
    getUser(userId, guildId) {
        const key = `${guildId}_${userId}`;
        return this.data.users[key] || {
            id: userId,
            guildId: guildId,
            xp: 0,
            level: 1,
            messages: 0,
            lastXpGain: 0
        };
    }

    async updateUser(userId, guildId, updates) {
        const key = `${guildId}_${userId}`;
        this.data.users[key] = { ...this.getUser(userId, guildId), ...updates };
        await this.saveData();
        return this.data.users[key];
    }

    async addXP(userId, guildId, xpGain = null) {
        const user = this.getUser(userId, guildId);
        const now = Date.now();
        
        // Prevent XP spam (1 minute cooldown)
        if (now - user.lastXpGain < 60000) {
            return { levelUp: false, user };
        }

        // Random XP gain between 15-25 if not specified
        const xpToAdd = xpGain || Math.floor(Math.random() * 11) + 15;
        const newXP = user.xp + xpToAdd;
        const newLevel = Math.floor(0.1 * Math.sqrt(newXP)) + 1;
        
        const levelUp = newLevel > user.level;
        
        const updatedUser = await this.updateUser(userId, guildId, {
            xp: newXP,
            level: newLevel,
            messages: user.messages + 1,
            lastXpGain: now
        });

        return { levelUp, user: updatedUser, xpGained: xpToAdd };
    }

    getTopUsers(guildId, limit = 10) {
        return Object.values(this.data.users)
            .filter(user => user.guildId === guildId)
            .sort((a, b) => b.xp - a.xp)
            .slice(0, limit);
    }

    // Birthday System
    setBirthday(userId, birthday) {
        this.data.birthdays[userId] = birthday;
        this.saveData();
    }

    getBirthday(userId) {
        return this.data.birthdays[userId];
    }

    getTodayBirthdays() {
        const today = new Date();
        const todayString = `${today.getMonth() + 1}-${today.getDate()}`;
        
        return Object.entries(this.data.birthdays)
            .filter(([userId, birthday]) => {
                const birthDate = new Date(birthday);
                return `${birthDate.getMonth() + 1}-${birthDate.getDate()}` === todayString;
            })
            .map(([userId, birthday]) => ({ userId, birthday }));
    }

    // Custom Commands
    setCustomCommand(guildId, command, response) {
        if (!this.data.customCommands[guildId]) {
            this.data.customCommands[guildId] = {};
        }
        this.data.customCommands[guildId][command] = response;
        this.saveData();
    }

    getCustomCommand(guildId, command) {
        return this.data.customCommands[guildId]?.[command];
    }

    deleteCustomCommand(guildId, command) {
        if (this.data.customCommands[guildId]) {
            delete this.data.customCommands[guildId][command];
            this.saveData();
            return true;
        }
        return false;
    }

    getCustomCommands(guildId) {
        return this.data.customCommands[guildId] || {};
    }
}

module.exports = SimpleDatabase;
