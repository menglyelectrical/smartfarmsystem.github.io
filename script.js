
const ESP32_BASE_URL = 'http://192.168.4.1';
const HEARTBEAT_INTERVAL_MS = 5000;

// Application State
let isOnline = false;

// DOM Elements
const statusBadge = document.getElementById('statusBadge');
const statusText = document.getElementById('statusText');
const btnRelay1 = document.getElementById('btnRelay1');
const btnRelay2 = document.getElementById('btnRelay2');

/**
 * Send HTTP GET request to ESP32
 * Uses no-cors and keepalive to ensure maximum responsiveness without CORS blocking.
 */
async function sendRelayCommand(endpoint) {
  const url = `${ESP32_BASE_URL}${endpoint}`;
  try {
    await fetch(url, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-cache',
      keepalive: true
    });
    setOnlineStatus(true);
  } catch (error) {
    console.warn(`Request failed for ${endpoint}:`, error);
    setOnlineStatus(false);
  }
}

/**
 * Periodically check if ESP32 AP is reachable
 */
async function checkConnection() {
  try {
    // Ping root or lightweight endpoint
    await fetch(ESP32_BASE_URL, {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-cache'
    });
    setOnlineStatus(true);
  } catch (err) {
    setOnlineStatus(false);
  }
}

/**
 * Update UI connection indicator
 */
function setOnlineStatus(online) {
  isOnline = online;
  statusBadge.classList.remove('online', 'offline', 'connecting');
  
  if (online) {
    statusBadge.classList.add('online');
    statusText.textContent = 'Connected (192.168.4.1)';
  } else {
    statusBadge.classList.add('offline');
    statusText.textContent = 'Disconnected - Retrying...';
  }
}

/**
 * Creates visual ripple animation on button press
 */
function createRipple(event, button) {
  const rippleContainer = button.querySelector('.btn-ripple-container');
  const rect = button.getBoundingClientRect();
  
  let x, y;
  if (event.touches && event.touches.length > 0) {
    x = event.touches[0].clientX - rect.left;
    y = event.touches[0].clientY - rect.top;
  } else {
    x = event.clientX - rect.left;
    y = event.clientY - rect.top;
  }

  const circle = document.createElement('span');
  const diameter = Math.max(rect.width, rect.height);
  const radius = diameter / 2;

  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${x - radius}px`;
  circle.style.top = `${y - radius}px`;
  circle.classList.add('ripple');

  // Clear older ripples
  rippleContainer.innerHTML = '';
  rippleContainer.appendChild(circle);
}

/**
 * Bind combined Touch & Mouse events for momentary switch logic
 */
function setupMomentaryButton(button, onEndpoint, offEndpoint) {
  let isPressed = false;

  const handlePress = (e) => {
    // Prevent mouse events from firing after touch events
    if (e.type === 'touchstart') e.preventDefault();
    if (isPressed) return;

    isPressed = true;
    button.classList.add('active');
    createRipple(e, button);
    sendRelayCommand(onEndpoint);
  };

  const handleRelease = (e) => {
    if (e.type === 'touchend') e.preventDefault();
    if (!isPressed) return;

    isPressed = false;
    button.classList.remove('active');
    sendRelayCommand(offEndpoint);
  };

  // Mouse Listeners
  button.addEventListener('mousedown', handlePress);
  button.addEventListener('mouseup', handleRelease);
  button.addEventListener('mouseleave', handleRelease); // Trigger OFF if mouse leaves button boundary

  // Touch Listeners (Mobile)
  button.addEventListener('touchstart', handlePress, { passive: false });
  button.addEventListener('touchend', handleRelease, { passive: false });
  button.addEventListener('touchcancel', handleRelease, { passive: false });
}

// Initialize Controls
document.addEventListener('DOMContentLoaded', () => {
  setupMomentaryButton(btnRelay1, '/r1on', '/r1off');
  setupMomentaryButton(btnRelay2, '/r2on', '/r2off');

  // Initial connection check & heartbeat loop
  checkConnection();
  setInterval(checkConnection, HEARTBEAT_INTERVAL_MS);
});