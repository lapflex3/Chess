import { useEffect, useRef, useState } from 'react';
import { initWizardChess } from './wizardChessEngine.js';
import { soundEngine } from './soundEngine';
import { usePWAInstall } from './usePWAInstall';

export default function App() {
  const initializedRef = useRef(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(soundEngine.getMuted());
  const [isAmbientPlaying, setIsAmbientPlaying] = useState(false);
  const [apkModalOpen, setApkModalOpen] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    initWizardChess();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSheetOpen(false);
        setApkModalOpen(false);
      } else if (e.key === 'm' || e.key === 'M') {
        const nextMute = soundEngine.toggleMute();
        setIsMuted(nextMute);
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleToggleSound = () => {
    soundEngine.ensureAudio();
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleAmbient = () => {
    soundEngine.ensureAudio();
    const active = soundEngine.toggleAmbient();
    setIsAmbientPlaying(active);
  };

  const handleRestoreUI = () => {
    const win = window as unknown as { wizardChess?: { toggleUI?: (force?: boolean) => void } };
    if (win.wizardChess?.toggleUI) {
      win.wizardChess.toggleUI(false);
    } else {
      document.body.classList.remove('cinematic-ui-hidden');
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) btnHide.textContent = 'Hide UI [H]';
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setApkModalOpen(true);
  };

  return (
    <>
      <div id="loading-overlay">
        <div className="loader-title">Wizard Chess</div>
        <div className="loader-bar-wrap">
          <div className="loader-bar" id="loader-bar"></div>
        </div>
        <div id="loader-text">Summoning Sanctum Architecture &amp; Sculpted Pieces...</div>
      </div>

      <div id="canvas-container"></div>

      {/* Transparent Watermark */}
      <div className="sanctum-watermark" aria-hidden="true">
        RazifApps@Nasadef™
      </div>

      <button
        type="button"
        className="hud-btn mobile-only-restore-ui"
        id="btn-mobile-show-ui"
        onClick={handleRestoreUI}
        title="Show HUD Controls"
      >
        Show UI
      </button>

      <div id="hud-top">
        <div className="hud-group" id="hud-left">
          <div className="brand-pill">
            <span className="brand-title">Wizard Chess</span>
          </div>
          <div className="status-pill" id="status-pill">
            <span className="turn-dot" id="turn-dot"></span>
            <span id="turn-text">White to Move</span>
            <span className="mode-badge" id="mode-badge">Playing as White</span>
          </div>
        </div>

        <button
          type="button"
          className={`hud-btn mobile-controls-trigger ${mobileSheetOpen ? 'active' : ''}`}
          id="btn-mobile-controls"
          aria-expanded={mobileSheetOpen}
          aria-controls="hud-right"
          onClick={() => setMobileSheetOpen((prev) => !prev)}
        >
          {mobileSheetOpen ? 'Close' : 'Controls'}
        </button>

        <div
          className={`mobile-sheet-backdrop ${mobileSheetOpen ? 'open' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setMobileSheetOpen(false);
          }}
          aria-hidden="true"
        ></div>

        <div
          className={`hud-group ${mobileSheetOpen ? 'mobile-sheet-open' : ''}`}
          id="hud-right"
        >
          <div
            className="mobile-sheet-handle-wrap"
            onClick={(e) => {
              e.stopPropagation();
              setMobileSheetOpen(false);
            }}
            aria-hidden="true"
          >
            <div className="mobile-sheet-handle"></div>
          </div>

          <div className="mobile-sheet-header">
            <span className="mobile-sheet-title">Controls</span>
            <button
              type="button"
              className="mobile-sheet-close"
              id="btn-mobile-sheet-close"
              onClick={(e) => {
                e.stopPropagation();
                setMobileSheetOpen(false);
              }}
              aria-label="Close Controls"
            >
              Close ✕
            </button>
          </div>

          <div className="mobile-sheet-section-label">Game Actions</div>

          <button
            className="hud-btn"
            id="btn-side-toggle"
            title="Switch between Playing as White and Playing as Black"
            onClick={() => setMobileSheetOpen(false)}
          >
            Play as Black
          </button>
          <button
            className="hud-btn"
            id="btn-ai-move"
            title="Let the AI make the next move immediately"
            onClick={() => setMobileSheetOpen(false)}
          >
            AI Move
          </button>
          <button
            className="hud-btn"
            id="btn-reset"
            title="Start a fresh game on the altar"
            onClick={() => setMobileSheetOpen(false)}
          >
            New Game
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">
            <span>Audio &amp; Ambience</span>
            <span className="mobile-sheet-section-sub">Shortcut: M</span>
          </div>

          <button
            type="button"
            className={`hud-btn audio-btn ${isMuted ? 'muted' : 'active'}`}
            id="btn-sound-toggle"
            title="Toggle Sound Effects (Shortcut: M)"
            onClick={handleToggleSound}
          >
            {isMuted ? '🔇 Sound: Off' : '🔊 Sound: On'}
          </button>

          <button
            type="button"
            className={`hud-btn audio-btn ${isAmbientPlaying ? 'active' : ''}`}
            id="btn-ambient-toggle"
            title="Toggle Gothic Cathedral Sanctuary Ambience"
            onClick={handleToggleAmbient}
          >
            {isAmbientPlaying ? '🕯️ Cathedral: On' : '🕯️ Cathedral: Off'}
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">
            <span>Device &amp; APK</span>
          </div>

          <button
            type="button"
            className="hud-btn install-btn"
            id="btn-install-apk"
            title="Install as native APK / Web app on your Android or device"
            onClick={handleInstallClick}
          >
            📥 {isInstalled ? 'App Installed ✓' : 'Install APK / App'}
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">
            <span>Camera Views</span>
            <span className="mobile-sheet-section-sub">Tap active view to flip</span>
          </div>

          <button
            className="hud-btn active"
            id="btn-cam-player"
            title="Player Camera (Click again to flip White / Black view)"
          >
            Player Cam
          </button>
          <button
            className="hud-btn"
            id="btn-cam-top"
            title="Overhead Board View (Click again to flip White / Black orientation)"
          >
            Overhead
          </button>
          <button
            className="hud-btn"
            id="btn-cam-side"
            title="Side Profile View (Click again to switch East / West side)"
          >
            Side
          </button>
          <button
            className="hud-btn"
            id="btn-cam-wide"
            title="Wide Cathedral View (Click again to switch North Rose / South Narthex)"
          >
            Cathedral
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">Display &amp; Gestures</div>

          <button
            className="hud-btn"
            id="btn-hide-ui"
            title="Toggle HUD visibility (Shortcut: H)"
            onClick={() => setMobileSheetOpen(false)}
          >
            Hide UI [H]
          </button>

          <div className="mobile-sheet-hint">
            <strong>Touch:</strong> Tap Piece to Move &nbsp;•&nbsp; 1-Finger Drag: Orbit &nbsp;•&nbsp; 2-Finger Drag: Pan &nbsp;•&nbsp; Pinch: Zoom
          </div>
        </div>
      </div>

      <div id="hud-bottom">
        <div className="hint-pill" id="controls-hint">
          <strong>Controls:</strong> Click Piece to Move &nbsp;•&nbsp; Left-Drag: Orbit &nbsp;•&nbsp; Right-Drag: Pan &nbsp;•&nbsp; Scroll: Zoom &nbsp;•&nbsp; M: Mute Sound &nbsp;•&nbsp; H: Hide UI
        </div>
        <div className="captured-pill" id="captured-tray"></div>
      </div>

      {/* APK & Device Installation Modal */}
      {apkModalOpen && (
        <div
          className="apk-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setApkModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="apk-modal-title"
        >
          <div className="apk-modal-card">
            <div className="apk-modal-header">
              <div className="apk-modal-title" id="apk-modal-title">
                <span>⚔️ Wizard Chess 3D</span>
                <span className="apk-badge">APK / PWA</span>
              </div>
              <button
                type="button"
                className="apk-modal-close"
                onClick={() => setApkModalOpen(false)}
                aria-label="Close installation dialog"
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', lineHeight: 1.5 }}>
              Install Wizard Chess 3D directly onto your Android device as a standalone WebAPK with hardware GPU acceleration, full offline capabilities, and instant launcher access.
            </p>

            <div className="apk-step-list">
              <div className="apk-step-item">
                <div className="apk-step-num">1</div>
                <div>
                  <strong>One-Click Install (Android Chrome / Edge):</strong>
                  <br />
                  Tap the button below. Android system will automatically package and install the application directly to your home screen.
                </div>
              </div>

              <div className="apk-step-item">
                <div className="apk-step-num">2</div>
                <div>
                  <strong>Browser Menu Fallback:</strong>
                  <br />
                  If the prompt doesn't open automatically, tap the browser menu (<strong>⋮</strong> or <strong>Share</strong> icon) and choose <strong>"Install App"</strong> or <strong>"Add to Home screen"</strong>.
                </div>
              </div>

              <div className="apk-step-item">
                <div className="apk-step-num">3</div>
                <div>
                  <strong>Offline &amp; Fullscreen:</strong>
                  <br />
                  Once installed, Wizard Chess runs in full immersion without browser URL bars, and all 3D cathedral models and sound effects are cached for offline play.
                </div>
              </div>
            </div>

            <div className="apk-footer-actions">
              {isInstallable && (
                <button
                  type="button"
                  className="apk-action-btn"
                  onClick={async () => {
                    await install();
                    setApkModalOpen(false);
                  }}
                >
                  📲 Install to Android Device Now
                </button>
              )}
              <button
                type="button"
                className="apk-modal-close"
                style={{ marginLeft: isInstallable ? 'auto' : '0', width: isInstallable ? 'auto' : '100%' }}
                onClick={() => setApkModalOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <div id="checkmate-overlay" role="status" aria-live="polite">
        <div className="checkmate-banner">
          <div className="checkmate-ornament">✦ &nbsp; Sanctum Judgment &nbsp; ✦</div>
          <div className="checkmate-crown" id="checkmate-crown">♔</div>
          <div className="checkmate-title" id="checkmate-title">Checkmate</div>
          <div className="checkmate-rule"></div>
          <div className="checkmate-subtitle" id="checkmate-subtitle">
            White Triumphs • The Black King Has Fallen
          </div>
          <div className="checkmate-actions">
            <button className="checkmate-btn" id="btn-checkmate-replay">
              Replay King Fall
            </button>
            <button className="checkmate-btn" id="btn-checkmate-newgame">
              New Game
            </button>
            <button className="checkmate-btn secondary" id="btn-checkmate-dismiss">
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
