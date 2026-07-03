// Apple Push API Tester - Backend Server
// Handles APNs push notification requests

const express = require('express');
const https = require('https');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('./'));

// Configure APNs credentials
const APNS_CONFIG = {
    teamId: process.env.APNS_TEAM_ID || 'YOUR_TEAM_ID',
    bundleId: process.env.APNS_BUNDLE_ID || 'com.example.pushtest',
    keyId: process.env.APNS_KEY_ID || 'YOUR_KEY_ID',
    privateKey: process.env.APNS_PRIVATE_KEY || null,
    production: process.env.APNS_PRODUCTION === 'true'
};

const APNS_HOST = APNS_CONFIG.production ? 'api.push.apple.com' : 'api.sandbox.push.apple.com';

// Generate JWT token for APNs
function generateToken() {
    const payload = {
        iss: APNS_CONFIG.teamId,
        iat: Math.floor(Date.now() / 1000)
    };

    if (!APNS_CONFIG.privateKey) {
        throw new Error('APNS_PRIVATE_KEY environment variable is not set');
    }

    return jwt.sign(payload, APNS_CONFIG.privateKey, {
        algorithm: 'ES256',
        keyid: APNS_CONFIG.keyId
    });
}

// Send push notification via APNs
function sendApnsPush(deviceToken, payload) {
    return new Promise((resolve, reject) => {
        try {
            const token = generateToken();
            const postData = JSON.stringify(payload);

            const options = {
                hostname: APNS_HOST,
                port: 443,
                path: `/3/device/${deviceToken}`,
                method: 'POST',
                headers: {
                    'authorization': `bearer ${token}`,
                    'apns-topic': APNS_CONFIG.bundleId,
                    'content-length': Buffer.byteLength(postData),
                    'content-type': 'application/json'
                }
            };

            const req = https.request(options, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    if (res.statusCode === 200) {
                        resolve({
                            success: true,
                            messageId: res.headers['apns-id'],
                            statusCode: res.statusCode
                        });
                    } else {
                        reject({
                            success: false,
                            statusCode: res.statusCode,
                            error: data
                        });
                    }
                });
            });

            req.on('error', (error) => {
                reject({
                    success: false,
                    error: error.message
                });
            });

            req.write(postData);
            req.end();
        } catch (error) {
            reject({
                success: false,
                error: error.message
            });
        }
    });
}

// Routes

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        apnsConfigured: !!APNS_CONFIG.privateKey
    });
});

// Send push notification
app.post('/send-push', async (req, res) => {
    try {
        const { deviceToken, title, body, badge } = req.body;

        // Validation
        if (!deviceToken) {
            return res.status(400).json({
                success: false,
                error: 'deviceToken is required'
            });
        }

        if (!title && !body) {
            return res.status(400).json({
                success: false,
                error: 'title or body is required'
            });
        }

        // Build APNs payload
        const apnsPayload = {
            aps: {
                alert: {
                    title: title || 'Notification',
                    body: body || ''
                },
                badge: badge || 1,
                sound: 'default',
                'mutable-content': 1,
                'custom-data': {
                    sentAt: new Date().toISOString(),
                    source: 'PushAPI-Test'
                }
            }
        };

        console.log(`[${new Date().toISOString()}] Sending push to device: ${deviceToken.substring(0, 20)}...`);
        console.log('Payload:', JSON.stringify(apnsPayload, null, 2));

        const result = await sendApnsPush(deviceToken, apnsPayload);

        res.json({
            success: true,
            messageId: result.messageId,
            timestamp: new Date().toISOString(),
            message: 'Push notification sent successfully'
        });
    } catch (error) {
        console.error('Error sending push:', error);
        res.status(500).json({
            success: false,
            error: error.error || error.message,
            statusCode: error.statusCode
        });
    }
});

// Configuration endpoint (for development)
app.get('/config', (req, res) => {
    res.json({
        apnsHost: APNS_HOST,
        bundleId: APNS_CONFIG.bundleId,
        production: APNS_CONFIG.production,
        keyIdConfigured: !!APNS_CONFIG.keyId,
        privateKeyConfigured: !!APNS_CONFIG.privateKey,
        teamId: APNS_CONFIG.teamId
    });
});

// Serve index.html for root path
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        error: err.message
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🔔 Apple Push API Tester running on http://localhost:${PORT}`);
    console.log(`\nAPNs Configuration:`);
    console.log(`  - Environment: ${APNS_CONFIG.production ? 'PRODUCTION' : 'SANDBOX'}`);
    console.log(`  - Bundle ID: ${APNS_CONFIG.bundleId}`);
    console.log(`  - Team ID: ${APNS_CONFIG.teamId}`);
    console.log(`  - Private Key: ${APNS_CONFIG.privateKey ? '✅ Configured' : '❌ Not configured'}`);
    console.log(`\nEnvironment Variables:`);
    console.log(`  - APNS_TEAM_ID`);
    console.log(`  - APNS_KEY_ID`);
    console.log(`  - APNS_BUNDLE_ID`);
    console.log(`  - APNS_PRIVATE_KEY (multiline format)`);
    console.log(`  - APNS_PRODUCTION (true/false)`);
    console.log('\n');
});

module.exports = app;