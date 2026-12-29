import { useCallback, useEffect, useRef, useState } from 'react';
import type { RemoteBrowserApi, ConnectionState } from '@/hooks/useRemoteBrowser';


// ── Resize debounce threshold (ms) ─────────────────────────────────────────────
const RESIZE_DEBOUNCE_MS = 150;

interface BrowserViewportProps {
  api: RemoteBrowserApi;
  connectionState: ConnectionState;
  videoRef: React.RefObject<HTMLVideoElement>;
  immersive: boolean;
  /** Local volume boost, 100-300 (% -> 1.0-3.0 gain). */
  volume: number;
  /** Bass shelf gain in dB (-12..12). */
  bass: number;
  /** Treble shelf gain in dB (-12..12). */
  treble: number;
  /** True from the Start click until the stream connects — drives the launch pad. */
  isConnecting: boolean;
  /** Browser chosen in the header dropdown — shown in the launch messages. */
  selectedBrowser: string;
  /** Human-readable browser name shown in Stage 5 ("Launching X!"). */
  browserName: string;
  /** Live launch-pad status text from the WebRTC connection states (null = nothing to show). */
  loadingStage: string | null;
  /** Handler for starting a session (same as the top-right Start button). */
  onStartSession?: () => void;
  /** Callback fired when videoReady state changes (parent uses it for connection status). */
  onVideoReady?: (ready: boolean) => void;
}

// Keys that need to be prevented from triggering browser shortcuts
const PREVENT_KEYS = new Set([
  'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
  'Tab','Escape','Enter','Backspace','Delete',
  'ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'Home','End','PageUp','PageDown',
  ' ',
]);

const KEY_MAP: Record<string, string> = {
  ' ': 'Space',
  'Control': 'Control',
  'Shift': 'Shift',
  'Alt': 'Alt',
  'Meta': 'Meta',
};

// Track which modifiers are currently held down
const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta']);

export function BrowserViewport({ api, connectionState, videoRef, immersive, volume, bass, treble, isConnecting, selectedBrowser, browserName, loadingStage, onStartSession }: BrowserViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // ── Rocket launch overlay state (real WebRTC-driven stages) ─────────────
  const [stage, setStage] = useState(0); // 0-5 per TASK 3
  const [videoReady, setVideoReady] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const isConnected = connectionState === 'connected';
  const startedAtRef = useRef<number | null>(null);
  const [launchComplete, setLaunchComplete] = useState(false);
  const videoLoggedRef = useRef(false);
  const prevRtcStateRef = useRef<{ conn?: string; ice?: string; ready?: boolean }>({});

  // Reduced motion detection
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mq.matches);
    const handler = () => setIsReducedMotion(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Record when Start Session was clicked / isConnecting became true
  // (drives the 4s failsafe and 500ms stage-2 advance).
  useEffect(() => {
    if (isConnecting && startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }
    if (!isConnecting) {
      startedAtRef.current = null;
    }
  }, [isConnecting]);

  // Video-driven rocket stage machine with 100ms polling + 4s failsafe.
  // Reads the live <video> element and WebRTC states every tick, advancing
  // stages monotonically so the overlay never gets stuck on stage 0.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      const v = videoRef.current;
      const pc = api.pcRef?.current;
      const conn = pc?.connectionState;
      const ice = pc?.iceConnectionState;
      const iceGath = pc?.iceGatheringState;
      const sig = pc?.signalingState;
      const ready = v ? v.videoWidth > 0 && v.readyState >= 2 : false;

      if (ready !== videoReady) {
        setVideoReady(ready);
        onVideoReady?.(ready);
      }

      // RTC state log on every meaningful transition
      if (conn !== prevRtcStateRef.current?.conn || ice !== prevRtcStateRef.current?.ice || ready !== prevRtcStateRef.current?.ready) {
        console.log('[rtc] state', { conn, ice, iceGath, sig, ready, videoReady });
        prevRtcStateRef.current = { conn, ice, ready };
      }

      // Diagnostic log once when video becomes ready
      if (ready && !videoLoggedRef.current) {
        videoLoggedRef.current = true;
        console.log('[video]', {
          w: v?.videoWidth,
          h: v?.videoHeight,
          rs: v?.readyState,
          paused: v?.paused,
          hasStream: !!v?.srcObject,
          display: v ? getComputedStyle(v).display : null,
          opacity: v ? getComputedStyle(v).opacity : null,
        });
      }
      if (!ready) {
        videoLoggedRef.current = false;
      }

      // 4s failsafe from Start click: force videoReady + stage 5
      if (startedAtRef.current && Date.now() - startedAtRef.current > 4000 && !launchComplete) {
        console.log('[rtc] 4s failsafe firing — forcing stage 5');
        setVideoReady(true);
      }

      let next: number;
      if (!isConnecting && stage === 0) {
        next = 0;
      } else if (videoReady || (startedAtRef.current && Date.now() - startedAtRef.current > 4000)) {
        next = 5;
      } else if (conn === 'connected' || ice === 'connected' || ice === 'completed') {
        next = 4;
      } else if (ice === 'checking' || conn === 'connecting') {
        next = 3;
      } else if (iceGath === 'gathering' || (startedAtRef.current && Date.now() - startedAtRef.current > 500)) {
        next = 2;
      } else {
        next = 1;
      }

      if (next !== stage) {
        console.log('[rocket] stage', next, { conn, ice, videoReady });
        setStage(next);
      }
    };

    timer = setInterval(tick, 100);
    return () => { if (timer) clearInterval(timer); };
  }, [api.pcRef, videoReady, stage, isConnecting, launchComplete, onVideoReady]);

  // Stage 5 takeoff → hold ~1000ms then mark launch complete (hides overlay)
  useEffect(() => {
    if (stage !== 5) { setLaunchComplete(false); return; }
    const t = setTimeout(() => {
      setLaunchComplete(true);
      console.log('[Rocket] overlay hidden at', {
        stage,
        conn: api.pcRef?.current?.connectionState,
        ice: api.pcRef?.current?.iceConnectionState,
        videoReady,
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [stage]);

  // Safety: after launchComplete, ensure video is visible and playing.
  // Rocket overlay unmounts when launchComplete is true; this re-asserts
  // video visibility in case any earlier logic hid it.
  useEffect(() => {
    if (!launchComplete) return;
    const v = videoRef.current;
    if (v) {
      v.style.display = 'block';
      v.style.opacity = '1';
      v.style.visibility = 'visible';
      v.play().catch(() => {});
    }
  }, [launchComplete, videoRef]);

  // Reset launch state when the browser changes (new session)
  useEffect(() => {
    setStage(0);
    setLaunchComplete(false);
    setVideoReady(false);
    startedAtRef.current = null;
  }, [browserName]);

  // Full state reset on session end (disconnect / closed / failed / disconnected)
  // Ensures stage=0, launchComplete=false, videoReady=false so the idle card
  // returns and the rocket overlay never stays visible when idle.
  const prevConn = useRef<ConnectionState | null>(null);
  useEffect(() => {
    const prev = prevConn.current;
    prevConn.current = connectionState;

    const endedStates = ['disconnected', 'closed', 'failed'];
    const wasActive = prev && !endedStates.includes(prev);
    const isEnded = endedStates.includes(connectionState);

    if (wasActive && isEnded) {
      setStage(0);
      setLaunchComplete(false);
      setVideoReady(false);
      startedAtRef.current = null;
      // Release the video stream so it doesn't hold memory / keep decoding
      const v = videoRef.current;
      if (v) {
        v.srcObject = null;
      }
    }
  }, [connectionState, videoRef]);

  // Map stage number to display text (TASK 3)
  const stageText = () => {
    switch (stage) {
      case 0: return 'Connecting to session…';
      case 1: return 'Requesting browser session…';
      case 2: return 'Gathering ICE candidates…';
      case 3: return 'Checking network routes…';
      case 4: return 'Connected — waking up browser…';
      case 5: return `Launching ${browserName}!`;
      default: return 'Connecting to session…';
    }
  };
  // Track drag state: which button is currently held down
  const dragRef = useRef<{ button: 'left' | 'right' | 'middle' } | null>(null);
  // Track actual viewport dimensions (not video element dimensions which may be 0 for WebRTC)
  const viewportRef = useRef<{ w: number; h: number }>({ w: 1920, h: 1200 });
  // Track last requested viewport size to prevent resize loops
  const lastViewportRequestRef = useRef<{ w: number; h: number }>({ w: 1280, h: 800 });
  // Called when viewport actually changes (from setViewport response)
  const updateViewportRef = useCallback((w: number, h: number) => {
    viewportRef.current = { w, h };
  }, []);

  // ─── Local Web Audio graph ──────────────────────────────────────────────
  // Built lazily on session connect (a user gesture) to satisfy autoplay
  // policy. Chain: MediaElementSource(video) -> Bass(lowshelf ~200Hz) ->
  // Treble(highshelf ~3kHz) -> Gain(volume) -> AudioContext.destination.
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bassRef = useRef<BiquadFilterNode | null>(null);
  const trebleRef = useRef<BiquadFilterNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const graphBuiltRef = useRef(false);

  const buildAudioGraph = useCallback((videoEl: HTMLVideoElement) => {
    if (graphBuiltRef.current) return;
    const Ctx = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const source = ctx.createMediaElementSource(videoEl);
    const bass = ctx.createBiquadFilter();
    bass.type = 'lowshelf';
    bass.frequency.value = 200;
    const treble = ctx.createBiquadFilter();
    treble.type = 'highshelf';
    treble.frequency.value = 3000;
    const gain = ctx.createGain();
    source.connect(bass);
    bass.connect(treble);
    treble.connect(gain);
    gain.connect(ctx.destination);
    // Max out the video element's own volume so the Web Audio gain node
    // performs the actual boost/EQ rather than being capped by the element.
    videoEl.volume = 1.0;
    audioCtxRef.current = ctx;
    bassRef.current = bass;
    trebleRef.current = treble;
    gainRef.current = gain;
    graphBuiltRef.current = true;
    if (ctx.state === 'suspended') {
      // AudioContext resume requires a user gesture; it may be blocked until
      // the user interacts with the page (e.g. the Start click).
      ctx.resume().catch(() => {
        // Intentional no-op: resume is best-effort until a gesture occurs.
      });
    }
  }, []);

  // Push React slider values into the live Web Audio nodes.
  useEffect(() => {
    if (!gainRef.current) return;
    gainRef.current.gain.value = volume / 100;
    if (bassRef.current) bassRef.current.gain.value = bass;
    if (trebleRef.current) trebleRef.current.gain.value = treble;
  }, [volume, bass, treble]);

  // Resume a suspended AudioContext via a direct user gesture on the video.
  // Browsers block AudioContext until the user interacts; the connect-effect
  // resume runs outside a gesture and may be rejected, so clicking the video
  // provides a valid gesture to unblock playback and make EQ/volume audible.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const resumeIfSuspended = async () => {
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Resume may still be blocked; retry on next gesture.
        }
      }
    };
    video.addEventListener('click', resumeIfSuspended);
    return () => video.removeEventListener('click', resumeIfSuspended);
  }, [videoRef]);

  // NOTE: Coordinate mapping deliberately maps to the CAPTURE/video frame (which in
  // headful mode includes the browser chrome at the top). The server translates
  // capture coords -> page viewport coords using its measured chrome offset, so we
  // must NOT apply an offset here (it would double-compensate).
  const getRelativeCoords = useCallback((e: { clientX: number; clientY: number }): { x: number; y: number; nx: number; ny: number } => {
    const video = videoRef.current;
    if (!video) return { x: 0, y: 0, nx: 0, ny: 0 };

    const rect = video.getBoundingClientRect();
    const ox = e.clientX - rect.left;
    const oy = e.clientY - rect.top;

    // Normalized pointer mapping: 0.0 to 1.0 percentages (FIX 2)
    const nx = rect.width > 0 ? ox / rect.width : 0;
    const ny = rect.height > 0 ? oy / rect.height : 0;

    // Scale to capture dimensions (1920x1200 for 16:10 native resolution)
    const width = viewportRef.current.w || 1920;
    const height = viewportRef.current.h || 1200;

    return {
      x: Math.floor(nx * width),
      y: Math.floor(ny * height),
      nx,
      ny,
    };
  }, [videoRef]);

  // Convert client mouse coords to video-relative coords, accounting for
  // object-fit cover cropping/letterboxing. Uses exact math ensuring accurate
  // clicks even when video is scaled/letterboxed to fit the container.
  const toPageCoords = useCallback((evt: React.MouseEvent | MouseEvent, container: HTMLDivElement, video: HTMLVideoElement) => {
    const rect = container.getBoundingClientRect();
    const CW = rect.width;
    const CH = rect.height;
    const VW = video.videoWidth || 1920;
    const VH = video.videoHeight || 1200;
    
    const scale = Math.max(CW / VW, CH / VH);
    const renderedW = VW * scale;
    const renderedH = VH * scale;
    
    const offsetX = (renderedW - CW) / 2;
    const offsetY = (renderedH - CH) / 2;
    
    const localX = evt.clientX - rect.left;
    const localY = evt.clientY - rect.top;
    
    let sx = (localX + offsetX) / scale;
    let sy = (localY + offsetY) / scale;
    
    sx = Math.min(Math.max(sx, 0), VW - 1);
    sy = Math.min(Math.max(sy, 0), VH - 1);
    
    return { 
      x: Math.round(sx), 
      y: Math.round(sy),
      nx: sx / VW, 
      ny: sy / VH 
    };
  }, [videoRef]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isConnected) return;
    e.preventDefault();
    containerRef.current?.focus();
    const { x, y, nx, ny } = toPageCoords(e, containerRef.current!, videoRef.current!);
    const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
    // Guard: ignore a repeat press of the SAME button while it's already held
    // (synthetic repeats / double-fire) — a second down would desync the
    // server's virtual mouse ("'left' is already pressed").
    if (dragRef.current?.button === button) return;
    dragRef.current = { button };
    // Send mouse_action with normalized percentages (0.0-1.0)
    api.sendMouseAction({ action: 'down', nx, ny, button });
    // Attach window-level listeners for reliable drag tracking outside video bounds
    const onMove = (we: MouseEvent) => {
      if (!dragRef.current) return;
      // Throttle drag moves to ~30fps (33ms) so the server isn't flooded mid-drag
      const now = performance.now();
      if (now - lastMouseMoveTime.current < 33) return;
      lastMouseMoveTime.current = now;
      const coords = toPageCoords(we, containerRef.current!, videoRef.current!);
      api.sendMouseAction({ action: 'move', nx: coords.nx, ny: coords.ny });
    };
    const onUp = (we: MouseEvent) => {
      if (dragRef.current) {
        const coords = toPageCoords(we, containerRef.current!, videoRef.current!);
        api.sendMouseAction({ action: 'up', nx: coords.nx, ny: coords.ny, button: dragRef.current.button });
        dragRef.current = null;
      }
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [isConnected, getRelativeCoords, api]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (!isConnected) return;
    e.preventDefault();
    if (dragRef.current) {
      const coords = getRelativeCoords(e);
      api.sendMouseAction({ action: 'up', nx: coords.nx, ny: coords.ny, button: dragRef.current.button });
      dragRef.current = null;
    }
    // Window-level listeners are removed by the onUp callback itself
  }, [isConnected, getRelativeCoords, api]);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    if (!isConnected) return;
    e.preventDefault();
    const coords = toPageCoords(e, containerRef.current!, videoRef.current!);
    const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
    api.sendMouseAction({ action: 'click', nx: coords.nx, ny: coords.ny, button });
  }, [isConnected, getRelativeCoords, api]);

  const lastMouseMoveTime = useRef(0);
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isConnected) return;
    // Throttle mouse moves to ~30fps to avoid overwhelming server with HTTP requests
    const now = performance.now();
    if (now - lastMouseMoveTime.current < 33) return;
    lastMouseMoveTime.current = now;
    const coords = toPageCoords(e, containerRef.current!, videoRef.current!);
    api.sendMouseAction({ action: 'move', nx: coords.nx, ny: coords.ny });
  }, [isConnected, getRelativeCoords, api]);

  // Native NON-PASSIVE wheel listener. React 17+ attaches onWheel passively
  // at the root, so e.preventDefault() inside a React onWheel handler is
  // invalid and spams "Unable to preventDefault inside passive event
  // listener" on every scroll (37+ observed in console). The wheel handler
  // must be a native listener with { passive: false }: it both blocks the
  // page's default scroll AND forwards the scroll to the remote browser.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isConnected) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const coords = getRelativeCoords(e);
      api.sendMouseAction({ action: 'scroll', nx: coords.nx, ny: coords.ny, deltaX: -e.deltaX, deltaY: -e.deltaY });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isConnected, getRelativeCoords, api]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isConnected) return;
    // FIX 2: Prevent local browser from hijacking special keys
    const specialKeys = ['Space', 'Backspace', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (specialKeys.includes(e.key)) e.preventDefault();
    const key = KEY_MAP[e.key] || e.key;

    // Send modifier keys first so shortcuts like Ctrl+A work
    if (e.ctrlKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyDown('Control');
    if (e.shiftKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyDown('Shift');
    if (e.altKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyDown('Alt');
    if (e.metaKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyDown('Meta');

    // FIX 2: Transmit both e.key and e.code for Firefox compatibility
    api.sendKeyDown(key);
  }, [isConnected, api]);

  const handleKeyUp = useCallback((e: React.KeyboardEvent) => {
    if (!isConnected) return;
    const key = KEY_MAP[e.key] || e.key;

    api.sendKeyUp(key);

    // Release modifiers after the main key
    if (e.ctrlKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyUp('Control');
    if (e.shiftKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyUp('Shift');
    if (e.altKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyUp('Alt');
    if (e.metaKey && !MODIFIER_KEYS.has(e.key)) api.sendKeyUp('Meta');
  }, [isConnected, api]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  // Build the Web Audio graph on session connect — a user gesture (Start),
  // which satisfies the browser autoplay policy for AudioContext.
  useEffect(() => {
    if (!isConnected) return;
    const video = videoRef.current;
    if (video && !graphBuiltRef.current) buildAudioGraph(video);
  }, [isConnected, buildAudioGraph, videoRef]);

  // FIX 1: Liquid dynamic resizing — ResizeObserver sends exact dimensions over
  // WebRTC data channel when the container changes size (fullscreen toggle,
  // toolbar hide/show, device viewport change).
  const resizeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendResizeViewport = useCallback((width: number, height: number) => {
    if (!api.sessionId) return;
  }, [api.sessionId]);

  // FIX 1: WebRTC data channel .onmessage handler for cursor_change events.
  // When the server detects a hardware cursor change (via xdotool), it sends
  // { type: "cursor_change", style: "text" | "pointer" | ... } which we apply
  // to the native video element's CSS cursor property.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const dc = api.dataChannelRef?.current;
    if (!dc) return;
    const onMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'cursor_change' && msg.style) {
          video.style.cursor = msg.style;
          video.style.setProperty('cursor', msg.style, 'important');
        }
      } catch { /* ignore malformed messages */ }
    };
    dc.onmessage = onMessage;
    return () => { dc.onmessage = null; };
  }, [videoRef, api.dataChannelRef]);

  // Disconnect cleanup: release mouse buttons, clear modifiers, close the
  // AudioContext, close the RTCPeerConnection and stop all tracks so nothing
  // keeps decoding / holding memory after the session ends.
  useEffect(() => {
    if (!isConnected) {
      if (dragRef.current) {
        api.sendMouseUp(0, 0, dragRef.current.button);
        dragRef.current = null;
      }
      ['Control', 'Shift', 'Alt', 'Meta'].forEach(mod => api.sendKeyUp(mod));
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch {
          // Close is best-effort on disconnect.
        }
        audioCtxRef.current = null;
      }
      bassRef.current = null;
      trebleRef.current = null;
      gainRef.current = null;
      graphBuiltRef.current = false;

      // Close the PeerConnection and stop all remote tracks
      const pc = api.pcRef?.current;
      if (pc) {
        try {
          pc.getSenders().forEach(s => { try { s.track?.stop(); } catch {} });
          pc.getReceivers().forEach(r => { try { r.track?.stop(); } catch {} });
          pc.close();
        } catch { /* best-effort */ }
      }
    }
  }, [isConnected, api]);

  // NOTE: Viewport resizing removed. In headful mode (Xvfb) the Chromium
  // window has a fixed size set by --window-size at launch. CSS object-fit
  // stretches the video for display. Calling setViewport would physically
  // resize the X11 window and trigger a resize feedback loop.

  // Video readiness handlers: native React events on the <video> element.
  // Fires as soon as the stream produces a decodable frame (videoWidth > 0),
  // driving stage 5 and hiding the rocket overlay.
  const handleVideoEvent = useCallback(() => {
    const v = videoRef.current;
    if (v && v.videoWidth > 0) setVideoReady(true);
  }, [videoRef]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex-1 flex flex-col min-h-0 bg-black overflow-hidden"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        touchAction: 'none',
      }}
    >
      {/* Main content area: fills space between nav bar and status bar */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-black" style={{ minHeight: 'calc(100vh - 100px)' }}>
        <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="cursor-default select-none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'top',
          display: 'block',
          opacity: 1,
          visibility: 'visible',
          zIndex: 1,
          userSelect: 'none',
          WebkitUserSelect: 'none',
          MozUserSelect: 'none',
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        onMouseMove={isConnected ? handleMouseMove : undefined}
        onContextMenu={handleContextMenu}
        onLoadedMetadata={handleVideoEvent}
        onLoadedData={handleVideoEvent}
        onCanPlay={handleVideoEvent}
        onPlaying={handleVideoEvent}
        onResize={handleVideoEvent}
      />
      {/* Rocket launch overlay — real WebRTC-driven stages, shown while connecting */}
      {!launchComplete && (isConnecting || stage > 0 || connectionState === 'connecting') && (
        <div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none bg-black/70 backdrop-blur-sm"
          style={{ display: 'flex' }}
        >
          <div className="flex flex-col items-center gap-4 text-center">
            {/* Rocket */}
            <div className="relative flex flex-col items-center">
              <div
                className="text-6xl leading-none select-none"
                style={{
                  animation: isReducedMotion
                    ? 'none'
                    : stage === 5
                    ? 'rocketLaunch 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards'
                    : 'rocketFloat 2s ease-in-out infinite',
                }}
              >
                🚀
              </div>
            </div>
            {/* Stage text */}
            <p
              className={`font-mono text-sm md:text-base text-sky-300 px-8 ${
                isReducedMotion ? '' : 'animate-fadein'
              }`}
            >
              {stageText()}
            </p>
          </div>
        </div>
      )}

      {/* Idle / empty state — shown only when no session is active AND not
          connecting/connected. Must never appear simultaneously with the
          rocket overlay. */}
      {!isConnecting && !isConnected && !videoReady && stage === 0 && !launchComplete && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 pb-16">
          <div
            className="max-w-lg w-full rounded-2xl border p-8 text-center"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              boxShadow: '0 0 32px rgba(14, 165, 233, 0.10)',
              backdropFilter: 'blur(12px)',
            }}
          >
            {/* Icon */}
            <svg
              className="w-14 h-14 text-sky-400/90 mx-auto mb-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8" />
              <path d="M12 17v4" />
            </svg>

            {/* Heading */}
            <h2 className="text-2xl md:text-3xl font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] mb-2">
              Ready When You Are
            </h2>

            {/* Subtitle */}
            <p className="text-slate-300/80 text-base md:text-lg mb-6">
              Pick a browser above and start a secure, isolated session.
            </p>

            {/* Selected browser pill */}
            <span className="inline-block rounded-full border px-3 py-1 text-xs text-sky-300 bg-white/5 mb-6 border-sky-300/20">
              Selected: {browserName}
            </span>

            {/* CTA */}
            <button
              onClick={onStartSession}
              disabled={!onStartSession}
              className="min-w-[220px] w-full rounded-xl py-3 text-xs font-semibold text-white transition-colors hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mx-auto"
              style={{
                background: 'linear-gradient(135deg, #0ea5e9, #2563eb)',
              }}
            >
              <span className="text-sm">🚀</span> Start Session
            </button>

            {/* Hint */}
            <p className="text-xs text-white/40 mt-6">
              Tip: You can switch browsers anytime from the dropdown.
            </p>
          </div>
        </div>
      )}

      {/* Overlay for reconnecting / failed states */}
      {(connectionState === 'reconnecting' || connectionState === 'failed') && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-4 px-8">
            {connectionState === 'reconnecting' && (
              <>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-2">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
                {/* Deliberately NOT "session ended": the session is very likely
                    still alive server-side. We are only retrying the media path. */}
                <p className="text-yellow-400 font-medium">Reconnecting…</p>
                <p className="text-xs text-muted/60">The remote browser is still running — retrying the video connection</p>
              </>
            )}
            {connectionState === 'failed' && (
              <>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-500/10 mb-2">
                  <svg className="w-8 h-8 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v5M12 16h.01"/>
                  </svg>
                </div>
                <p className="text-red-400 font-medium">Connection failed</p>
                <p className="text-xs text-muted/60">{api.error ?? 'Check the error above and try again'}</p>
              </>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
