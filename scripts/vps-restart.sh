#!/bin/bash
# Cloud Browser - VPS Restart Script
# Quick restart without full redeployment

cd /root/my-cloud-browser

# Kill any existing processes from a prior run (idempotent)
pkill -f "node.*dist-server/server/main.js" 2>/dev/null || true
pkill -f "Xvfb" 2>/dev/null || true
pkill -f "ffmpeg" 2>/dev/null || true
pkill -f "chromium" 2>/dev/null || true
pkill -f "openbox" 2>/dev/null || true

# Clean up X11 lock files and ensure the X99 socket directory is clear
rm -f /tmp/.X99-lock
rm -rf /tmp/.X11-unix/X99

# Set the file-descriptor limit for this shell and every child process.
# Chromium opens 300+ concurrent sockets on modern sites (YouTube, etc.) and
# crashes with ERR_INSUFFICIENT_RESOURCES above the default 1024 limit.
# The fallback chain means: try 65536, if that fails try the hard limit, if that
# fails just continue with whatever the shell has. Never abort the restart
# because of this.
ulimit -n 65536 2>/dev/null || ulimit -n "$(ulimit -Hn)" 2>/dev/null || true
echo "  ulimit -n = $(ulimit -n)"

# Start Xvfb on :99 with 1920x1200 as the maximum RANDR canvas.
# +extension RANDR enables resizing the screen geometry dynamically.
if ! pgrep -f "Xvfb.*:99" >/dev/null 2>&1; then
  echo "  starting Xvfb..."
  Xvfb :99 -screen 0 1920x1200x24 +extension RANDR &
  sleep 1
  # Verify Xvfb started
  if ! pgrep -f "Xvfb.*:99" >/dev/null 2>&1; then
    echo "ERROR: Xvfb failed to start!"
    exit 1
  fi
  echo "  Xvfb started on :99"
else
  echo "  Xvfb already running"
fi

# Set up PulseAudio null sink for capture-only audio
echo "  setting up PulseAudio capture sink..."
pactl load-module module-null-sink sink_name=cloud_sink rate=48000 channels=2 >/dev/null 2>&1 || true
pactl set-default-sink cloud_sink >/dev/null 2>&1 || true
pactl set-default-source cloud_sink.monitor >/dev/null 2>&1 || true
export PULSE_CAPTURE_SOURCE=cloud_sink.monitor

# Start the Node server
echo "  starting Node server..."
export DISPLAY=:99
export PORT=3001
nohup node dist-server/server/main.js > server.log 2>&1 &

# Wait for the server to be ready (poll up to 30s)
echo "  waiting for server to start..."
for i in $(seq 1 30); do
  if curl -s http://localhost:3001/api/session/status >/dev/null 2>&1; then
    echo "  Server started successfully"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "ERROR: Server failed to start after 30 seconds. Check server.log:"
    tail -20 server.log
    exit 1
  fi
  sleep 1
done

echo "=== Restart Successful! ==="
echo "Access at: http$(curl -s ifconfig.me):3001/"
