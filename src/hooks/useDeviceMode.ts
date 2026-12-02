import { useState, useEffect } from 'react';

export type DeviceMode = 'desktop' | 'mobile';
export type DeviceModeOverride = 'auto' | DeviceMode;

interface NavigatorUAData {
  mobile?: boolean;
  platform?: string;
}

function detectHardwareDevice(): { device: DeviceMode; label: string } {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { device: 'desktop', label: 'Desktop' };
  }

  const nav = navigator as Navigator & { userAgentData?: NavigatorUAData };
  const ua = navigator.userAgent || '';

  // 1. Modern Client Hints API
  const uaDataMobile = nav.userAgentData?.mobile;

  // 2. Classic User-Agent hardware detection
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);

  // 3. Touch-primary pointer hardware check (coarse pointer + no hover = phone/tablet)
  const isCoarseOnly =
    window.matchMedia?.('(pointer: coarse)').matches &&
    window.matchMedia?.('(hover: none)').matches;

  // 4. Viewport width check (laptop/desktop screens >= 1024px)
  const isSmallViewport = window.innerWidth < 1024;

  const isMobileHardware = Boolean(uaDataMobile) || isMobileUA || (isCoarseOnly && window.innerWidth < 1100);

  if (isMobileHardware) {
    return {
      device: 'mobile',
      label: /iPad|Tablet/i.test(ua) ? 'Tablet' : 'Mobile',
    };
  }

  if (isSmallViewport) {
    return {
      device: 'mobile',
      label: 'Compact Window',
    };
  }

  return {
    device: 'desktop',
    label: 'Laptop / Desktop',
  };
}

export function useDeviceMode() {
  const [detected, setDetected] = useState<{ device: DeviceMode; label: string }>(() =>
    detectHardwareDevice()
  );
  const [modeOverride, setModeOverride] = useState<DeviceModeOverride>('auto');

  useEffect(() => {
    const update = () => setDetected(detectHardwareDevice());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  const activeMode: DeviceMode = modeOverride === 'auto' ? detected.device : modeOverride;

  return {
    activeMode,
    isDesktop: activeMode === 'desktop',
    isMobile: activeMode === 'mobile',
    detectedDevice: detected.device,
    hardwareLabel: detected.label,
    modeOverride,
    setModeOverride,
  };
}
