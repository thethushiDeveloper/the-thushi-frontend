import React, { useEffect, useState, useRef, useCallback } from 'react';
import { ShieldAlert, Lock } from 'lucide-react';
import './ScreenshotProtection.css';

const DEFAULT_WARNING = 'Screenshots and screen capture are strictly prohibited in the Pro Collection.';

/**
 * Multi-layered client-side anti-screenshot, anti-capture, and content protection
 * for Pro Collection views and Pro Item Detail pages.
 */
const ScreenshotProtection = ({ active = true, watermarkLabel = '' }) => {
  const [isBlurred, setIsBlurred] = useState(false);
  const [shieldMessage, setShieldMessage] = useState('');
  const [toastWarning, setToastWarning] = useState('');
  const shieldTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const triggerToast = useCallback((msg) => {
    setToastWarning(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastWarning(''), 3200);
  }, []);

  const triggerShield = useCallback((msg = DEFAULT_WARNING, durationMs = 3500) => {
    setShieldMessage(msg);
    if (shieldTimerRef.current) clearTimeout(shieldTimerRef.current);
    if (durationMs > 0) {
      shieldTimerRef.current = setTimeout(() => setShieldMessage(''), durationMs);
    }
  }, []);

  useEffect(() => {
    if (!active) {
      document.body.classList.remove('pro-screenshot-restricted');
      setIsBlurred(false);
      setShieldMessage('');
      setToastWarning('');
      return;
    }

    document.body.classList.add('pro-screenshot-restricted');

    const isEditableTarget = (target) => {
      if (!target || !target.tagName) return false;
      const tag = target.tagName.toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const handleKeyEvent = (e) => {
      const key = (e.key || '').toLowerCase();
      const code = (e.code || '').toLowerCase();
      const isPrintScreen = key === 'printscreen' || code === 'printscreen' || e.keyCode === 44;

      // PrintScreen (with or without modifiers)
      if (isPrintScreen) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield('Screenshot attempt blocked. Screenshots are strictly prohibited in the Pro Collection.');
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText('').catch(() => {});
          }
        } catch (_) {}
        return false;
      }

      // Windows Snipping Tool / Game Bar / macOS Screenshot shortcuts
      const isWinSnip = e.metaKey && e.shiftKey && (key === 's' || key === 'r');
      const isWinGameBar = e.metaKey && (key === 'g' || (e.altKey && key === 'r'));
      const isMacScreenshot = e.metaKey && e.shiftKey && ['3', '4', '5', '6'].includes(key);

      if (isWinSnip || isWinGameBar || isMacScreenshot) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield('Screen capture shortcut blocked. Screenshots are strictly prohibited.');
        return false;
      }

      // Print, Save, View Source, DevTools
      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      const isPrintOrSave = ctrlOrMeta && (key === 'p' || key === 's' || key === 'u');
      const isDevTools =
        key === 'f12' ||
        e.keyCode === 123 ||
        (ctrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key));

      if (isPrintOrSave || isDevTools) {
        e.preventDefault();
        e.stopPropagation();
        triggerToast('Printing, saving, and developer tools are disabled in the Pro Collection.');
        return false;
      }

      // Block Ctrl/Cmd+C outside editable fields
      if (ctrlOrMeta && key === 'c' && !isEditableTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        triggerToast('Copying content is disabled in the Pro Collection.');
        return false;
      }
    };

    const handleContextMenu = (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      triggerToast('Right-click is disabled to protect Pro Collection designs.');
    };

    const handleDragStart = (e) => {
      e.preventDefault();
    };

    const handleCopyOrCut = (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      triggerToast('Copying is disabled in the Pro Collection.');
    };

    const handleWindowBlur = () => {
      setIsBlurred(true);
    };

    const handleWindowFocus = () => {
      setIsBlurred(false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        setIsBlurred(true);
      } else {
        setIsBlurred(false);
      }
    };

    const handlePointerRestore = () => {
      if (!document.hidden && document.hasFocus()) {
        setIsBlurred(false);
      }
    };

    window.addEventListener('keydown', handleKeyEvent, true);
    window.addEventListener('keyup', handleKeyEvent, true);
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('copy', handleCopyOrCut, true);
    document.addEventListener('cut', handleCopyOrCut, true);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerdown', handlePointerRestore, { passive: true });

    return () => {
      document.body.classList.remove('pro-screenshot-restricted');
      window.removeEventListener('keydown', handleKeyEvent, true);
      window.removeEventListener('keyup', handleKeyEvent, true);
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('copy', handleCopyOrCut, true);
      document.removeEventListener('cut', handleCopyOrCut, true);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerdown', handlePointerRestore);
      if (shieldTimerRef.current) clearTimeout(shieldTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [active, triggerShield, triggerToast]);

  if (!active) return null;

  const resolvedWatermark = watermarkLabel || 'THE THUSHI • PRO PROTECTED';
  const showCurtain = isBlurred || Boolean(shieldMessage);

  return (
    <>
      {/* Subtle non-intrusive diagonal watermark overlay */}
      <div className="pro-protection-watermark" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, idx) => (
          <span key={idx}>{resolvedWatermark}</span>
        ))}
      </div>

      {/* Warning Toast for blocked actions */}
      {toastWarning && !showCurtain && (
        <div className="pro-protection-toast" role="alert">
          <ShieldAlert size={18} />
          <span>{toastWarning}</span>
        </div>
      )}

      {/* Full-screen Privacy Curtain when window loses focus or capture key is pressed */}
      {showCurtain && (
        <div className="pro-privacy-curtain" role="dialog" aria-modal="true">
          <div className="pro-privacy-curtain-card">
            <div className="pro-privacy-curtain-icon">
              <Lock size={34} />
            </div>
            <h3>Protected Pro Collection</h3>
            <p>
              {shieldMessage ||
                'Content is hidden while the window is inactive. Screenshots and screen recording are strictly prohibited.'}
            </p>
            {shieldMessage && !isBlurred && (
              <button
                type="button"
                className="pro-privacy-resume-btn"
                onClick={() => setShieldMessage('')}
              >
                Resume Viewing
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ScreenshotProtection;
