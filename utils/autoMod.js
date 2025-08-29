class AutoModeration {
    constructor() {
        this.userMessageTracking = new Map(); // userId -> { messages: [], warnings: 0 }
        this.spamThreshold = 5; // messages
        this.spamTimeWindow = 10000; // 10 seconds
        this.maxWarnings = 3;
        
        // Basic bad words list (you can expand this)
        this.badWords = [
            // Profanity
            'fuck', 'shit', 'bitch', 'damn', 'hell', 'ass', 'crap',
            // Slurs and offensive terms (censored for safety)
            'n***a', 'f****t', 'r****d', 'c**t',
            // Discord invite patterns
            'discord.gg/', 'discordapp.com/invite/', 'discord.com/invite/'
        ];
        
        // Regex patterns for various violations
        this.patterns = {
            excessiveCaps: /[A-Z]{8,}/g,
            excessiveEmojis: /([\u{1f300}-\u{1f5ff}\u{1f900}-\u{1f9ff}\u{1f600}-\u{1f64f}\u{1f680}-\u{1f6ff}\u{2600}-\u{26ff}\u{2700}-\u{27bf}\u{1f1e6}-\u{1f1ff}\u{1f191}-\u{1f251}\u{1f004}\u{1f0cf}\u{1f170}-\u{1f171}\u{1f17e}-\u{1f17f}\u{1f18e}\u{3030}\u{2b50}\u{2b55}\u{2934}-\u{2935}\u{2b05}-\u{2b07}\u{2b1b}-\u{2b1c}\u{3297}\u{3299}\u{303d}\u{00a9}\u{00ae}\u{2122}\u{23f3}\u{24c2}\u{23e9}-\u{23ef}\u{25b6}\u{23f8}-\u{23fa}]){10,}/gu,
            discordInvite: /(https?:\/\/)?(www\.)?(discord\.(gg|io|me|li)|discordapp\.com\/invite|discord\.com\/invite)\/[a-z0-9]+/gi,
            massMentions: /@(everyone|here)|<@[!&]?\d{17,19}>/g
        };
    }

    // Check for spam (multiple messages in short time)
    checkSpam(userId, message) {
        const now = Date.now();
        
        if (!this.userMessageTracking.has(userId)) {
            this.userMessageTracking.set(userId, { messages: [], warnings: 0 });
        }
        
        const userData = this.userMessageTracking.get(userId);
        
        // Add current message
        userData.messages.push({ content: message.content, timestamp: now });
        
        // Remove old messages outside time window
        userData.messages = userData.messages.filter(msg => 
            now - msg.timestamp < this.spamTimeWindow
        );
        
        // Check if spam threshold exceeded
        if (userData.messages.length >= this.spamThreshold) {
            return {
                isSpam: true,
                messageCount: userData.messages.length,
                timeWindow: this.spamTimeWindow / 1000
            };
        }
        
        return { isSpam: false };
    }

    // Check for bad words
    checkBadWords(content) {
        const lowerContent = content.toLowerCase();
        const foundBadWords = [];
        
        for (const badWord of this.badWords) {
            if (lowerContent.includes(badWord.toLowerCase())) {
                foundBadWords.push(badWord);
            }
        }
        
        return {
            hasBadWords: foundBadWords.length > 0,
            badWords: foundBadWords
        };
    }

    // Check for excessive caps
    checkExcessiveCaps(content) {
        const capsMatches = content.match(this.patterns.excessiveCaps);
        return {
            hasExcessiveCaps: capsMatches && capsMatches.length > 0,
            capsText: capsMatches
        };
    }

    // Check for excessive emojis
    checkExcessiveEmojis(content) {
        const emojiMatches = content.match(this.patterns.excessiveEmojis);
        return {
            hasExcessiveEmojis: emojiMatches && emojiMatches.length > 0,
            emojiCount: emojiMatches ? emojiMatches[0].length : 0
        };
    }

    // Check for Discord invites
    checkDiscordInvites(content) {
        const inviteMatches = content.match(this.patterns.discordInvite);
        return {
            hasInvites: inviteMatches && inviteMatches.length > 0,
            invites: inviteMatches
        };
    }

    // Check for mass mentions
    checkMassMentions(content) {
        const mentionMatches = content.match(this.patterns.massMentions);
        return {
            hasMassMentions: mentionMatches && mentionMatches.length >= 5,
            mentionCount: mentionMatches ? mentionMatches.length : 0
        };
    }

    // Main auto-moderation check
    checkMessage(message) {
        const userId = message.author.id;
        const content = message.content;
        
        const violations = [];
        
        // Check spam
        const spamCheck = this.checkSpam(userId, message);
        if (spamCheck.isSpam) {
            violations.push({
                type: 'spam',
                severity: 'high',
                details: `${spamCheck.messageCount} messages in ${spamCheck.timeWindow} seconds`
            });
        }
        
        // Check bad words
        const badWordsCheck = this.checkBadWords(content);
        if (badWordsCheck.hasBadWords) {
            violations.push({
                type: 'badWords',
                severity: 'high',
                details: `Contains: ${badWordsCheck.badWords.join(', ')}`
            });
        }
        
        // Check excessive caps
        const capsCheck = this.checkExcessiveCaps(content);
        if (capsCheck.hasExcessiveCaps) {
            violations.push({
                type: 'excessiveCaps',
                severity: 'low',
                details: `Excessive capitals: ${capsCheck.capsText.join(', ')}`
            });
        }
        
        // Check excessive emojis
        const emojiCheck = this.checkExcessiveEmojis(content);
        if (emojiCheck.hasExcessiveEmojis) {
            violations.push({
                type: 'excessiveEmojis',
                severity: 'medium',
                details: `${emojiCheck.emojiCount} consecutive emojis`
            });
        }
        
        // Check Discord invites
        const inviteCheck = this.checkDiscordInvites(content);
        if (inviteCheck.hasInvites) {
            violations.push({
                type: 'discordInvites',
                severity: 'medium',
                details: `Discord invites: ${inviteCheck.invites.join(', ')}`
            });
        }
        
        // Check mass mentions
        const mentionCheck = this.checkMassMentions(content);
        if (mentionCheck.hasMassMentions) {
            violations.push({
                type: 'massMentions',
                severity: 'high',
                details: `${mentionCheck.mentionCount} mentions`
            });
        }
        
        return {
            hasViolations: violations.length > 0,
            violations: violations,
            userId: userId
        };
    }

    // Get suggested action based on violations
    getSuggestedAction(violations, userWarnings = 0) {
        const highSeverityViolations = violations.filter(v => v.severity === 'high');
        const mediumSeverityViolations = violations.filter(v => v.severity === 'medium');
        
        if (highSeverityViolations.length > 0) {
            if (userWarnings >= this.maxWarnings) {
                return 'timeout'; // Mute for 10 minutes
            } else if (userWarnings >= 2) {
                return 'warn';
            } else {
                return 'delete';
            }
        } else if (mediumSeverityViolations.length > 0) {
            return userWarnings >= 2 ? 'warn' : 'delete';
        } else {
            return 'warn'; // Low severity
        }
    }

    // Add warning to user
    addWarning(userId) {
        if (!this.userMessageTracking.has(userId)) {
            this.userMessageTracking.set(userId, { messages: [], warnings: 0 });
        }
        
        const userData = this.userMessageTracking.get(userId);
        userData.warnings++;
        
        return userData.warnings;
    }

    // Get user warnings
    getUserWarnings(userId) {
        const userData = this.userMessageTracking.get(userId);
        return userData ? userData.warnings : 0;
    }

    // Clean up old tracking data
    cleanup() {
        const now = Date.now();
        const maxAge = 3600000; // 1 hour
        
        for (const [userId, userData] of this.userMessageTracking.entries()) {
            // Remove old messages
            userData.messages = userData.messages.filter(msg => 
                now - msg.timestamp < this.spamTimeWindow
            );
            
            // Remove users with no recent activity
            if (userData.messages.length === 0 && userData.warnings === 0) {
                this.userMessageTracking.delete(userId);
            }
        }
    }
}

module.exports = AutoModeration;
