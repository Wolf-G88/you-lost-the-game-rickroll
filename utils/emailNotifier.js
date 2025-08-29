const nodemailer = require('nodemailer');

class EmailNotifier {
    constructor() {
        this.transporter = null;
        this.isEnabled = false;
        this.initialize();
    }

    initialize() {
        try {
            // Check if email configuration is available
            if (!process.env.EMAIL_SERVICE || !process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.NOTIFICATION_EMAIL) {
                console.log('📧 Email notifications disabled - missing configuration');
                return;
            }

            // Create transporter
            this.transporter = nodemailer.createTransport({
                service: process.env.EMAIL_SERVICE || 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS
                }
            });

            this.isEnabled = true;
            console.log('📧 Email notifications enabled');

        } catch (error) {
            console.error('❌ Failed to initialize email notifications:', error.message);
        }
    }

    async sendNotification(subject, message, errorDetails = null) {
        if (!this.isEnabled || !this.transporter) {
            console.log('📧 Email notification skipped - not enabled');
            return false;
        }

        try {
            const timestamp = new Date().toISOString();
            const hostname = require('os').hostname();
            
            let htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0;">
                        <h1 style="margin: 0; display: flex; align-items: center;">
                            🤖 FloofBot Alert
                        </h1>
                        <p style="margin: 5px 0 0 0; opacity: 0.9;">Wolf Clan Family Server</p>
                    </div>
                    
                    <div style="background: white; padding: 20px; border: 1px solid #ddd; border-radius: 0 0 10px 10px;">
                        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                            <h2 style="color: #e74c3c; margin-top: 0;">⚠️ ${subject}</h2>
                            <p style="color: #333; margin: 10px 0;">${message}</p>
                        </div>
                        
                        <div style="border-left: 4px solid #3498db; padding-left: 15px; margin: 20px 0;">
                            <h3 style="color: #2c3e50; margin-top: 0;">📊 System Information</h3>
                            <p><strong>🕒 Timestamp:</strong> ${timestamp}</p>
                            <p><strong>💻 Server:</strong> ${hostname}</p>
                            <p><strong>🌐 Platform:</strong> ${process.platform}</p>
                            <p><strong>🔢 Node Version:</strong> ${process.version}</p>
                        </div>`;

            if (errorDetails) {
                htmlContent += `
                        <div style="border-left: 4px solid #e74c3c; padding-left: 15px; margin: 20px 0;">
                            <h3 style="color: #c0392b; margin-top: 0;">🐛 Error Details</h3>
                            <pre style="background: #f8f9fa; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 12px;">${errorDetails}</pre>
                        </div>`;
            }

            htmlContent += `
                        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center;">
                            <p style="color: #7f8c8d; font-size: 14px;">
                                🐺 This is an automated message from FloofBot monitoring system<br>
                                Please check your Discord bot server as soon as possible
                            </p>
                        </div>
                    </div>
                </div>
            `;

            const mailOptions = {
                from: `"FloofBot Monitor" <${process.env.EMAIL_USER}>`,
                to: process.env.NOTIFICATION_EMAIL,
                subject: `🚨 FloofBot Alert: ${subject}`,
                html: htmlContent,
                text: `FloofBot Alert: ${subject}\n\n${message}\n\nTimestamp: ${timestamp}\nServer: ${hostname}\n${errorDetails ? `\nError Details:\n${errorDetails}` : ''}`
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log('📧 Email notification sent successfully:', info.messageId);
            return true;

        } catch (error) {
            console.error('❌ Failed to send email notification:', error.message);
            return false;
        }
    }

    // Specific notification methods
    async notifyBotCrash(error) {
        const errorStack = error.stack || error.message || 'Unknown error';
        return await this.sendNotification(
            'Bot Crashed',
            'FloofBot has crashed unexpectedly and may need to be restarted. Please check the server immediately.',
            errorStack
        );
    }

    async notifyBotDisconnect(reason) {
        return await this.sendNotification(
            'Bot Disconnected',
            `FloofBot has disconnected from Discord. Reason: ${reason || 'Unknown'}. The bot may attempt to reconnect automatically.`
        );
    }

    async notifyBotRestart() {
        return await this.sendNotification(
            'Bot Restarted',
            'FloofBot has been restarted and is attempting to reconnect to Discord.'
        );
    }

    async notifyBotOnline() {
        return await this.sendNotification(
            'Bot Online',
            'FloofBot has successfully connected to Discord and is now operational.'
        );
    }

    async notifyError(errorMessage, errorDetails = null) {
        return await this.sendNotification(
            'Bot Error',
            `FloofBot encountered an error: ${errorMessage}`,
            errorDetails
        );
    }

    // Test method
    async testEmailNotification() {
        return await this.sendNotification(
            'Test Notification',
            'This is a test email to verify that FloofBot email notifications are working correctly.'
        );
    }
}

module.exports = EmailNotifier;
