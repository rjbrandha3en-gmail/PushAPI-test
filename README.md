# 🔔 Apple Push API Tester

A dedicated webapp for testing Apple Push Notifications (APNs) API with an integrated timer that sends push notifications when you leave the app.

## Features

✅ **Interactive Timer** - Set a countdown timer from 1 to 3600 seconds  
✅ **Push on Background** - Automatically sends push notification when app leaves foreground  
✅ **Local Notifications** - Shows local browser notifications with custom title/body  
✅ **APNs Integration** - Full Apple Push Notification service integration  
✅ **Real-time Logs** - Track all push events and errors in real-time  
✅ **Persistent Config** - Saves your settings in localStorage  
✅ **Sound Alert** - Plays audio notification when timer completes  
✅ **PWA Support** - Works as a Progressive Web App on iOS

## Getting Started

### Prerequisites

- Node.js 14+
- Apple Developer Account
- APNs Certificate or Key
- Device token for testing

### Installation

1. Clone the repository:
```bash
git clone https://github.com/rjbrandha3en-gmail/PushAPI-Test.git
cd PushAPI-Test
```

2. Install dependencies:
```bash
npm install
```

3. Configure APNs credentials:
```bash
export APNS_TEAM_ID="YOUR_TEAM_ID"
export APNS_KEY_ID="YOUR_KEY_ID"
export APNS_BUNDLE_ID="com.example.pushtest"
export APNS_PRIVATE_KEY="$(cat /path/to/AuthKey_*.p8)"
```

4. Start the server:
```bash
npm start
```

5. Open in browser:
```
http://localhost:3000
```

## Configuration

### APNs Setup

1. **Get Your Team ID**: Apple Developer Account → Account Settings
2. **Create a Key**: Certificates, Identifiers & Profiles → Keys → Create a new key
   - Enable "Apple Push Notifications service (APNs)"
   - Download the `.p8` file
3. **Get Your Bundle ID**: Identifiers section in Apple Developer
4. **Get Device Token**: Your app must call `UNUserNotificationCenter` to get the device token

### Environment Variables

Set these before running the server:

```bash
APNS_TEAM_ID          # Your Apple Developer Team ID (10 char)
APNS_KEY_ID           # Your APNs Key ID (10 char)
APNS_BUNDLE_ID        # Your app's bundle ID (e.g., com.example.app)
APNS_PRIVATE_KEY      # Full content of your AuthKey_.p8 file
APNS_PRODUCTION       # Set to 'true' for production, 'false' for sandbox (default: false)
PORT                  # Server port (default: 3000)
```

### Example Configuration

```bash
export APNS_TEAM_ID="ABC1234567"
export APNS_KEY_ID="XYZ9876543"
export APNS_BUNDLE_ID="com.mycompany.testapp"
export APNS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgZnBe...truncated...
-----END PRIVATE KEY-----"
export APNS_PRODUCTION=false
```

## Usage

1. **Get Your Device Token**:
   - Your iOS app should implement `UNUserNotificationCenter`
   - Request user permission for notifications
   - Retrieve device token from `application(_:didFinishLaunchingWithOptions:)` or `userNotificationCenter(_:willPresent:withCompletionHandler:)`

2. **Configure the Tester**:
   - Paste your device token in the "Device Token" field
   - Configure notification title and body
   - Verify server endpoint URL

3. **Start Timer**:
   - Enter duration in seconds
   - Click "Start"
   - Leave the app before timer completes
   - Receive push notification on your device

4. **View Logs**:
   - All events are logged in real-time
   - Check status box for success/error messages
   - Use "Clear Logs" to reset

## API Endpoints

### POST /send-push

Send a push notification to a device.

**Request:**
```json
{
  "deviceToken": "64-char-hex-token",
  "title": "Notification Title",
  "body": "Notification message",
  "badge": 1
}
```

**Response (Success):**
```json
{
  "success": true,
  "messageId": "uuid-from-apns",
  "timestamp": "2024-01-15T10:30:00Z",
  "message": "Push notification sent successfully"
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error message",
  "statusCode": 400
}
```

### GET /health

Check server health and APNs configuration status.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00Z",
  "apnsConfigured": true
}
```

### GET /config

Get current APNs configuration (development only).

**Response:**
```json
{
  "apnsHost": "api.sandbox.push.apple.com",
  "bundleId": "com.example.app",
  "production": false,
  "keyIdConfigured": true,
  "privateKeyConfigured": true,
  "teamId": "ABC1234567"
}
```

## Troubleshooting

### "APNS_PRIVATE_KEY environment variable is not set"

**Solution**: Set the environment variable before starting:
```bash
export APNS_PRIVATE_KEY="$(cat ~/path/to/AuthKey_ABC1234567.p8)"
npm start
```

### "Invalid device token"

**Solution**: 
- Verify the token is 64 hex characters
- Ensure it's a valid token from your target device
- Check that bundle ID matches

### Push not received

**Checklist:**
- [ ] Device token is valid and from the correct device
- [ ] Bundle ID matches your app's configuration
- [ ] APNs certificate/key is valid and not expired
- [ ] Using correct environment (sandbox vs production)
- [ ] App has notification permissions enabled on device
- [ ] Device is connected and online

### "BadDeviceToken" error

**Solution**:
- Token may be for a different app/bundle ID
- Token might have expired
- Try regenerating a fresh token from your device

## Browser Support

- ✅ Chrome/Edge (Desktop & Android)
- ✅ Firefox (Desktop)
- ✅ Safari (Desktop & iOS)
- ✅ iOS Safari (PWA mode)

## Project Structure

```
.
├── index.html          # Main webapp UI
├── styles.css          # Styling and animations
├── app.js              # Frontend logic (timer, UI)
├── server.js           # Backend (APNs integration)
├── package.json        # Node dependencies
├── manifest.json       # PWA configuration
└── README.md           # This file
```

## APNs Payload Structure

The app sends the following payload to APNs:

```json
{
  "aps": {
    "alert": {
      "title": "Timer Complete!",
      "body": "Your timer has finished!"
    },
    "badge": 1,
    "sound": "default",
    "mutable-content": 1,
    "custom-data": {
      "sentAt": "2024-01-15T10:30:00Z",
      "source": "PushAPI-Test"
    }
  }
}
```

## Security Notes

⚠️ **Never commit your APNS private key to version control**

- Use environment variables for sensitive data
- Keep `.p8` files secure
- Rotate keys periodically
- Use separate keys for sandbox and production
- Implement rate limiting in production

## Performance

- Lightweight frontend (~50KB gzipped)
- Efficient background timer handling
- JWT tokens generated on-demand
- Connection pooling ready for scaling

## Limitations

- Sandbox testing only (can enable production mode)
- Single device token at a time (modify for bulk sending)
- Local browser notifications require permission
- Background timer accuracy depends on OS scheduler

## Future Enhancements

- [ ] Bulk device token support
- [ ] Custom sound selection
- [ ] Scheduled notifications
- [ ] Rich media (images/video)
- [ ] VoIP push support
- [ ] Analytics dashboard
- [ ] Device management UI

## Contributing

Feel free to submit issues and pull requests!

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Check Apple's [APNs Documentation](https://developer.apple.com/documentation/usernotifications)
- Review [Error codes and troubleshooting](https://developer.apple.com/documentation/usernotifications/handling_notifications_and_notification-related_actions)
- Create an issue in this repository

---

**Made with ❤️ for testing Apple Push Notifications**