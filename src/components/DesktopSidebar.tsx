import React from 'react';
import { ScreenId } from '../types.ts';
import { DeviceModeOverride } from '../hooks/useDeviceMode.ts';

interface DesktopSidebarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  activeBookingsCount: number;
  availableCount: number;
  totalCount: number;
  onSimulateSensorChange: () => void;
  userName: string;
  userRole: 'driver' | 'renter';
  hardwareLabel: string;
  modeOverride: DeviceModeOverride;
  onChangeModeOverride: (mode: DeviceModeOverride) => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentScreen,
  onNavigate,
  activeBookingsCount,
  availableCount,
  totalCount,
  onSimulateSensorChange,
  userName,
  userRole,
  hardwareLabel,
  modeOverride,
  onChangeModeOverride,
}) => {
  const navItems: {
    id: ScreenId;
    label: string;
    subtitle: string;
    icon: string;
    matchScreens: ScreenId[];
    badge?: number;
  }[] = [
    {
      id: 'journey',
      label: 'Explore & Map',
      subtitle: 'Live Mysuru Grid',
      icon: 'map',
      matchScreens: ['journey', 'parking-details'],
    },
    {
      id: 'slot-select',
      label: 'Select Bay Slots',
      subtitle: 'Interactive Floor Plan',
      icon: 'grid_view',
      matchScreens: ['slot-select'],
    },
    {
      id: 'active-journey',
      label: 'FastPass & Active',
      subtitle: 'Live Gate Telemetry',
      icon: 'qr_code_2',
      matchScreens: ['active-journey', 'booking-confirmation'],
    },
    {
      id: 'my-bookings',
      label: 'My Bookings',
      subtitle: 'Passes & Receipts',
      icon: 'confirmation_number',
      matchScreens: ['my-bookings'],
      badge: activeBookingsCount,
    },
    {
      id: 'driver-companion',
      label: 'Driver Companion',
      subtitle: 'EV & Route HUD',
      icon: 'electric_bolt',
      matchScreens: ['driver-companion'],
    },
    {
      id: 'renter-dashboard',
      label: 'Host Bay Portal',
      subtitle: 'Space Provider',
      icon: 'garage',
      matchScreens: ['renter-dashboard'],
    },
  ];

  return (
    <aside className="w-64 xl:w-72 shrink-0 h-screen sticky top-0 bg-[#0b0e13] border-r border-white/10 flex flex-col justify-between p-4 z-40 select-none">
      {/* Top Branding */}
      <div className="flex flex-col gap-5">
        <div
          onClick={() => onNavigate('journey')}
          className="flex items-center justify-between px-2 py-1 cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#00e5ff] flex items-center justify-center text-[#001f24] font-black text-base shadow-[0_0_18px_rgba(0,229,255,0.45)] group-hover:scale-105 transition-transform">
              IQ
            </div>
            <div className="flex flex-col">
              <span className="font-black text-lg tracking-tight text-white leading-none">
                SpotIQ
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#00e5ff] mt-1">
                Mysuru Smart City
              </span>
            </div>
          </div>
        </div>

        {/* Live Telemetry Summary Card */}
        <div className="rounded-2xl bg-[#141820] border border-white/5 p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider font-bold text-[#849396]">
              Live Grid Status
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#aff833]">
              <span className="w-2 h-2 rounded-full bg-[#aff833] animate-pulse" />
              {availableCount}/{totalCount} Free
            </span>
          </div>
          <button
            type="button"
            onClick={onSimulateSensorChange}
            className="w-full py-2 px-3 rounded-xl bg-[#aff833]/15 hover:bg-[#aff833]/25 border border-[#aff833]/30 text-[#aff833] text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">sensors</span>
            <span>Simulate IoT Sensor</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#849396] px-2.5 mb-1">
            Navigation
          </span>
          {navItems.map((item) => {
            const isActive = item.matchScreens.includes(currentScreen);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/40 shadow-[0_0_16px_rgba(0,229,255,0.15)]'
                    : 'text-[#bac9cc] hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="material-symbols-outlined text-[20px] shrink-0"
                    style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    {item.icon}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className={`text-xs truncate ${isActive ? 'font-extrabold' : 'font-semibold'}`}>
                      {item.label}
                    </span>
                    <span className="text-[10px] text-[#849396] truncate">{item.subtitle}</span>
                  </div>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#aff833] text-[#0b0e13] text-[10px] font-black">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Device Info + User Profile */}
      <div className="flex flex-col gap-3 pt-4 border-t border-white/10">
        {/* Hardware Mode Indicator & Switcher */}
        <div className="rounded-xl bg-[#141820] border border-white/5 p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-[#849396] font-semibold flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-[#00e5ff]">laptop_mac</span>
              {hardwareLabel}
            </span>
            <span className="text-[#00e5ff] font-bold uppercase">
              {modeOverride === 'auto' ? 'Auto' : modeOverride}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 bg-[#0b0e13] p-0.5 rounded-lg border border-white/5">
            {(['auto', 'desktop', 'mobile'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeModeOverride(m)}
                className={`py-1 rounded-md text-[10px] font-bold capitalize transition-colors cursor-pointer ${
                  modeOverride === m
                    ? 'bg-[#00e5ff] text-[#001f24]'
                    : 'text-[#849396] hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Account Button */}
        <button
          type="button"
          onClick={() => onNavigate('auth-driver')}
          className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#141820] hover:bg-[#1c212c] border border-white/5 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover ring-2 ring-[#00e5ff]/50 shrink-0"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAGRvsXIOJDp9oMBinPRaixXzHoRoqvLlDWpVZaGVVMADqRr-5vz_r82-reMEib9yUk2-4rT1nm6hbCRc1wb53Rz0hFcOf7yE4RCEPC_rxo9cHpK1YFjqH0P67Uu6BMD5SMo2vPADXeL7Kl7h0jcdlswANDcMh0axJAwekG6K47JBGz-Ghj93w4E-EC_elrw7Jh3bYvhR6EJpl3zXQuNFIqvh6LZlQx34b8kQWDwUjFU1dh0yGF4Ydf5w"
            />
            <div className="flex flex-col text-left min-w-0">
              <span className="text-xs font-bold text-white truncate">{userName}</span>
              <span className="text-[10px] text-[#849396] capitalize">
                {userRole === 'renter' ? 'Space Host' : 'Driver Account'}
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[18px] text-[#849396]">logout</span>
        </button>
      </div>
    </aside>
  );
};
