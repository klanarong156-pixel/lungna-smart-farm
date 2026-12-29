window.SmartFarmConfig = Object.freeze({
  mqtt: {
    url: 'wss://w1ee1d8d.ala.asia-southeast1.emqxsl.com:8084/mqtt',
    transport: 'wss',
    port: 8084,
    path: '/mqtt',
    defaultUsername: 'smartfarm-dashboard',
    // Three missed 10-second firmware beats provide tolerance for Wi-Fi jitter.
    heartbeatTimeoutMs: 30000,
    commandTimeoutMs: 9000,
    scheduleCommandTimeoutMs: 15000,
    topics: {
      online: 'smartfarm/status/online',
      device: 'smartfarm/status/device',
      dht11: 'smartfarm/sensor/dht11',
      relayStatus: id => `smartfarm/relay/${id}/status`,
      relaySet: id => `smartfarm/relay/${id}/set`,
      modeStatus: 'smartfarm/mode/status',
      modeSet: 'smartfarm/mode/set',
      emergencyStatus: 'smartfarm/emergency/status',
      systemError: 'smartfarm/system/error',
      scheduleStatus: id => `smartfarm/schedule/${id}/status`,
      scheduleSet: id => `smartfarm/schedule/${id}/set`
    },
    subscriptions: [
      'smartfarm/status/online',
      'smartfarm/status/device',
      'smartfarm/sensor/dht11',
      'smartfarm/relay/+/status',
      'smartfarm/mode/status',
      'smartfarm/emergency/status',
      'smartfarm/system/error',
      'smartfarm/schedule/+/status'
    ]
  },
  scheduleSlotCount: 4,
  relays: [
    { id: 'pump', label: 'ปั๊มน้ำ', pin: 'D5 / GPIO14', icon: '◉' },
    { id: 'zone1', label: 'โซน 1', pin: 'D6 / GPIO12', icon: '🌿' },
    // Display label changed to Zone 2; keep the legacy id/topic for firmware compatibility.
    { id: 'lighthome', label: 'โซน 2', pin: 'D7 / GPIO13', icon: '🌿' },
    { id: 'lightsala', label: 'ไฟศาลา', pin: 'D8 / GPIO15', icon: '✦' }
  ],
  // Coarse regional forecast reference only; never use the farm's exact position.
  weather: { latitude: 7.5, longitude: 100.0, timezone: 'Asia/Bangkok' }
});
