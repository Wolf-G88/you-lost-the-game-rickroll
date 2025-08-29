const { createCanvas, loadImage } = require('canvas');
const axios = require('axios');

/**
 * Creates a mystical teal glow frame around a user's profile picture
 * @param {string} avatarUrl - The Discord user's avatar URL
 * @param {number} size - The desired output size (default: 256)
 * @returns {Buffer} - The processed image as a buffer
 */
async function createGlowFrame(avatarUrl, size = 256) {
    try {
        // Create canvas with extra space for glow effect
        const canvas = createCanvas(size, size);
        const ctx = canvas.getContext('2d');
        
        // Download the avatar image with better headers
        const response = await axios({
            method: 'GET',
            url: avatarUrl,
            responseType: 'arraybuffer',
            headers: {
                'User-Agent': 'FloofBot/1.0.0 (Discord Bot)',
                'Accept': 'image/png,image/jpeg,image/gif,image/webp,image/*'
            },
            timeout: 10000 // 10 second timeout
        });
        
        // Load the image with error handling
        let avatarImage;
        try {
            avatarImage = await loadImage(Buffer.from(response.data));
        } catch (imageError) {
            console.warn('⚠️ Failed to load avatar image, using default Discord avatar format...');
            // If the original fails, try forcing PNG format
            const pngAvatarUrl = avatarUrl.replace(/\.(webp|gif)/, '.png');
            const pngResponse = await axios({
                method: 'GET',
                url: pngAvatarUrl,
                responseType: 'arraybuffer',
                headers: {
                    'User-Agent': 'FloofBot/1.0.0 (Discord Bot)',
                    'Accept': 'image/png'
                },
                timeout: 10000
            });
            avatarImage = await loadImage(Buffer.from(pngResponse.data));
        }
        
        // Clear canvas with transparent background
        ctx.clearRect(0, 0, size, size);
        
        // Calculate dimensions
        const centerX = size / 2;
        const centerY = size / 2;
        const radius = (size * 0.35); // Main circle radius
        const glowRadius = (size * 0.45); // Glow effect radius
        
        // Create multiple glow layers for depth
        const glowLayers = [
            { radius: glowRadius, opacity: 0.1, blur: 25 },
            { radius: glowRadius * 0.9, opacity: 0.15, blur: 20 },
            { radius: glowRadius * 0.8, opacity: 0.2, blur: 15 },
            { radius: glowRadius * 0.7, opacity: 0.3, blur: 10 },
            { radius: glowRadius * 0.6, opacity: 0.4, blur: 5 }
        ];
        
        // Draw glow layers (outermost to innermost)
        glowLayers.forEach(layer => {
            ctx.save();
            ctx.filter = `blur(${layer.blur}px)`;
            ctx.globalAlpha = layer.opacity;
            
            // Create radial gradient for glow
            const gradient = ctx.createRadialGradient(
                centerX, centerY, 0,
                centerX, centerY, layer.radius
            );
            gradient.addColorStop(0, 'rgba(0, 255, 255, 1)'); // Bright teal center
            gradient.addColorStop(0.3, 'rgba(0, 200, 200, 0.8)'); // Medium teal
            gradient.addColorStop(0.6, 'rgba(0, 150, 150, 0.4)'); // Darker teal
            gradient.addColorStop(1, 'rgba(0, 100, 100, 0)'); // Fade to transparent
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, layer.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
        
        // Draw the main circular border with mystical patterns
        ctx.save();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.9)';
        ctx.shadowColor = 'rgba(0, 255, 255, 0.8)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        
        // Draw inner mystical border
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        
        // Create circular clipping path for avatar
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.clip();
        
        // Draw the avatar image
        const avatarSize = radius * 2;
        ctx.drawImage(
            avatarImage,
            centerX - radius,
            centerY - radius,
            avatarSize,
            avatarSize
        );
        ctx.restore();
        
        // Add subtle sparkle effects
        const sparkles = [
            { x: centerX - radius * 0.7, y: centerY - radius * 0.7, size: 3 },
            { x: centerX + radius * 0.8, y: centerY - radius * 0.6, size: 2 },
            { x: centerX - radius * 0.9, y: centerY + radius * 0.5, size: 2 },
            { x: centerX + radius * 0.6, y: centerY + radius * 0.8, size: 3 },
        ];
        
        sparkles.forEach(sparkle => {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.shadowColor = 'rgba(0, 255, 255, 0.6)';
            ctx.shadowBlur = 4;
            ctx.beginPath();
            ctx.arc(sparkle.x, sparkle.y, sparkle.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
        
        // Return the canvas as a buffer
        return canvas.toBuffer('image/png');
        
    } catch (error) {
        console.error('❌ Error creating glow frame:', error);
        throw error;
    }
}

/**
 * Creates a attachment object for Discord from the glow frame buffer
 * @param {Buffer} imageBuffer - The processed image buffer
 * @param {string} filename - The filename for the attachment
 * @returns {Object} - Discord attachment object
 */
function createDiscordAttachment(imageBuffer, filename = 'glow-avatar.png') {
    return {
        attachment: imageBuffer,
        name: filename
    };
}

module.exports = {
    createGlowFrame,
    createDiscordAttachment
};
