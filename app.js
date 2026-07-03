// Apple Push API Tester - Main Application

class PushAPITester {
    constructor() {
        this.timerInterval = null;
        this.timeRemaining = 0;
        this.isRunning = false;
        this.logs = [];
        this.notificationPermission = false;

        this.initializeElements();
        this.attachEventListeners();
        this.requestNotificationPermission();
        this.setupBackgroundHandling();
    }

    initializeElements() {
        this.timerInput = document.getElementById('timerInput');
        this.startBtn = document.getElementById('startBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.timerMinutes = document.getElementById('timerMinutes');
        this.timerSeconds = document.getElementById('timerSeconds');
        this.timerStatus = document.getElementById('timerStatus');
        this.timerSection = document.querySelector('.timer-section');

        this.deviceToken = document.getElementById('deviceToken');
        this.pushTitle = document.getElementById('pushTitle');
        this.pushBody = document.getElementById('pushBody');
        this.serverUrl = document.getElementById('serverUrl');
        this.testPushBtn = document.getElementById('testPushBtn');

        this.statusBox = document.getElementById('statusBox');
        this.clearLogsBtn = document.getElementById('clearLogsBtn');
    }

    attachEventListeners() {
        this.startBtn.addEventListener('click', () => this.startTimer());
        this.resetBtn.addEventListener('click', () => this.resetTimer());
        this.testPushBtn.addEventListener('click', () => this.sendTestPush());
        this.clearLogsBtn.addEventListener('click', () => this.clearLogs());

        // Load saved values from localStorage
        this.loadFromLocalStorage();

        // Save to localStorage on input change
        this.deviceToken.addEventListener('change', () => this.saveToLocalStorage());
        this.pushTitle.addEventListener('change', () => this.saveToLocalStorage());
        this.pushBody.addEventListener('change', () => this.saveToLocalStorage());
        this.serverUrl.addEventListener('change', () => this.saveToLocalStorage());
    }

    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                this.notificationPermission = permission === 'granted';
                if (this.notificationPermission) {
                    this.log('✅ Notification permission granted', 'success');
                } else {
                    this.log('❌ Notification permission denied', 'error');
                }
            });
        } else if ('Notification' in window && Notification.permission === 'granted') {
            this.notificationPermission = true;
            this.log('✅ Notifications enabled', 'success');
        }
    }

    setupBackgroundHandling() {
        // Detect when the app goes to background
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.isRunning) {
                this.log('📱 App moved to background - timer continues', 'warning');
                this.startBackgroundTimer();
            } else if (!document.hidden && this.isRunning) {
                this.log('📱 App returned to foreground', 'info');
            }
        });

        // Handle page unload
        window.addEventListener('beforeunload', () => {
            if (this.isRunning) {
                // Store timer state in sessionStorage for potential recovery
                sessionStorage.setItem('timerState', JSON.stringify({
                    timeRemaining: this.timeRemaining,
                    startTime: Date.now()
                }));
            }
        });
    }

    startTimer() {
        if (this.isRunning) {
            return;
        }

        const seconds = parseInt(this.timerInput.value);
        if (isNaN(seconds) || seconds <= 0) {
            this.log('⚠️ Please enter a valid number of seconds', 'warning');
            return;
        }

        this.timeRemaining = seconds;
        this.isRunning = true;
        this.startBtn.disabled = true;
        this.timerInput.disabled = true;
        this.timerSection.classList.add('timer-active');
        this.updateTimerDisplay();
        this.log(`⏱️ Timer started for ${seconds} seconds`, 'info');
        this.timerStatus.textContent = 'Running...';

        this.timerInterval = setInterval(() => this.tick(), 1000);
    }

    tick() {
        this.timeRemaining--;
        this.updateTimerDisplay();

        if (this.timeRemaining <= 0) {
            this.onTimerComplete();
        }
    }

    updateTimerDisplay() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        this.timerMinutes.textContent = String(minutes).padStart(2, '0');
        this.timerSeconds.textContent = String(seconds).padStart(2, '0');
    }

    onTimerComplete() {
        clearInterval(this.timerInterval);
        this.isRunning = false;
        this.startBtn.disabled = false;
        this.timerInput.disabled = false;
        this.timerSection.classList.remove('timer-active');
        this.timerStatus.textContent = 'Completed!';
        this.log('✅ Timer completed!', 'success');

        // Play notification sound
        this.playNotificationSound();

        // Show local notification
        this.showLocalNotification();

        // Send push notification via server
        this.sendPushNotification();
    }

    resetTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        this.timeRemaining = 0;
        this.isRunning = false;
        this.startBtn.disabled = false;
        this.timerInput.disabled = false;
        this.timerSection.classList.remove('timer-active');
        this.updateTimerDisplay();
        this.timerStatus.textContent = 'Ready';
        this.log('🔄 Timer reset', 'info');
    }

    async sendPushNotification() {
        const token = this.deviceToken.value.trim();
        const title = this.pushTitle.value;
        const body = this.pushBody.value;
        const serverUrl = this.serverUrl.value.trim();

        if (!token) {
            this.log('❌ Device token is required', 'error');
            return;
        }

        if (!serverUrl) {
            this.log('❌ Server endpoint URL is required', 'error');
            return;
        }

        try {
            this.log(`📤 Sending push notification to ${serverUrl}...`, 'info');
            const response = await fetch(serverUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    deviceToken: token,
                    title: title,
                    body: body,
                    badge: 1,
                    timestamp: new Date().toISOString()
                })
            });

            if (response.ok) {
                const result = await response.json();
                this.log(`✅ Push sent successfully: ${result.messageId || 'OK'}`, 'success');
            } else {
                const error = await response.text();
                this.log(`❌ Server error: ${response.status} - ${error}`, 'error');
            }
        } catch (error) {
            this.log(`❌ Failed to send push: ${error.message}`, 'error');
        }
    }

    async sendTestPush() {
        this.log('🧪 Sending test push notification...', 'info');
        await this.sendPushNotification();
    }

    showLocalNotification() {
        if (this.notificationPermission && 'Notification' in window) {
            try {
                new Notification(this.pushTitle.value, {
                    body: this.pushBody.value,
                    icon: '🔔',
                    badge: '🔔',
                    tag: 'timer-notification',
                    requireInteraction: true
                });
                this.log('🔔 Local notification shown', 'success');
            } catch (error) {
                this.log(`⚠️ Could not show notification: ${error.message}`, 'warning');
            }
        }
    }

    playNotificationSound() {
        // Play a simple beep using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            // Play beep
            oscillator.frequency.value = 1000; // 1kHz
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.log('Could not play sound:', error);
        }
    }

    startBackgroundTimer() {
        // Continue tracking time in background
        const startTime = Date.now();
        const targetTime = startTime + (this.timeRemaining * 1000);

        const checkTimer = setInterval(() => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            this.timeRemaining = Math.max(0, this.timeRemaining - elapsed);

            if (this.timeRemaining <= 0) {
                clearInterval(checkTimer);
                this.onTimerComplete();
            }
        }, 1000);
    }

    log(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = `[${timestamp}] ${message}`;
        this.logs.push({ message: logEntry, type });

        // Keep only last 50 logs
        if (this.logs.length > 50) {
            this.logs.shift();
        }

        this.updateStatusBox();
    }

    updateStatusBox() {
        this.statusBox.innerHTML = this.logs
            .map(log => `<div class="log-entry ${log.type}">${log.message}</div>`)
            .join('');
        this.statusBox.scrollTop = this.statusBox.scrollHeight;
    }

    clearLogs() {
        this.logs = [];
        this.statusBox.innerHTML = '<p class="status-text">Logs cleared</p>';
        this.log('🗑️ Logs cleared', 'info');
    }

    saveToLocalStorage() {
        const data = {
            deviceToken: this.deviceToken.value,
            pushTitle: this.pushTitle.value,
            pushBody: this.pushBody.value,
            serverUrl: this.serverUrl.value
        };
        localStorage.setItem('pushTesterConfig', JSON.stringify(data));
    }

    loadFromLocalStorage() {
        const saved = localStorage.getItem('pushTesterConfig');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.deviceToken.value = data.deviceToken || '';
                this.pushTitle.value = data.pushTitle || 'Timer Complete!';
                this.pushBody.value = data.pushBody || 'Your timer has finished!';
                this.serverUrl.value = data.serverUrl || 'http://localhost:3000/send-push';
            } catch (error) {
                console.error('Error loading saved config:', error);
            }
        }
    }
}

// Initialize the app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.pushTester = new PushAPITester();
    });
} else {
    window.pushTester = new PushAPITester();
}