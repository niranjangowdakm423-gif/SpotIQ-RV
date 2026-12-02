import React, { useState } from 'react';
import { ScreenId, ParkingMode } from '../types.ts';
import { ParkingSlot, calculateParkingFee } from '../utils/parkingRules.ts';
import { SlotIndicator } from '../components/SlotIndicator.tsx';

interface SelectParkingSlotProps {
  onNavigate: (screen: ScreenId) => void;
  slots: ParkingSlot[];
  selectedSlot: ParkingSlot;
  onSelectSlot: (slot: ParkingSlot) => void;
  onToggleSlotStatus: (slotId: string) => void;
  durationHours: number;
  onUpdateDuration: (hours: number) => void;
  parkingMode: ParkingMode;
  onChangeParkingMode: (mode: ParkingMode) => void;
  activeLevel: 'B1' | 'B2' | 'B3';
  onChangeLevel: (level: 'B1' | 'B2' | 'B3') => void;
  isDesktop?: boolean;
}

export const SelectParkingSlot: React.FC<SelectParkingSlotProps> = ({
  onNavigate,
  slots,
  selectedSlot,
  onSelectSlot,
  onToggleSlotStatus,
  durationHours,
  onUpdateDuration,
  parkingMode,
  onChangeParkingMode,
  activeLevel,
  onChangeLevel,
  isDesktop = false,
}) => {
  const isUnlimited = parkingMode === 'unlimited';
  const [showAiFitPreview, setShowAiFitPreview] = useState(false);

  // Host-provided bay dimensions (width × depth × clearance height)
  const bayDims = selectedSlot.dimensions ?? (
    selectedSlot.type === 'accessible'
      ? { widthM: 3.4, depthM: 5.5, heightM: 2.4 }
      : selectedSlot.type === 'ev'
      ? { widthM: 2.7, depthM: 5.4, heightM: 2.3 }
      : { widthM: 2.4, depthM: 5.0, heightM: 2.2 }
  );
  const currentSlots = slots.filter((s) => s.level === activeLevel);
  const openSlotsCount = currentSlots.filter((s) => s.status === 'available').length;
  const openUnlimitedCount = currentSlots.filter(
    (s) => (s.status === 'available' || s.status === 'selected') && s.supportsUnlimited
  ).length;
  const totalCost = calculateParkingFee(selectedSlot.ratePerHour || 30, durationHours);
  const selectedSlotInvalidForUnlimited = isUnlimited && !selectedSlot.supportsUnlimited;

  const handleModeSwitch = (nextMode: ParkingMode) => {
    onChangeParkingMode(nextMode);
    if (nextMode === 'unlimited' && !selectedSlot.supportsUnlimited) {
      // Auto-pick the nearest available ∞ Flex bay on this level (or across any level)
      const levelCandidate = currentSlots.find(
        (s) => (s.status === 'available' || s.status === 'selected') && s.supportsUnlimited
      );
      if (levelCandidate) {
        onSelectSlot(levelCandidate);
      } else {
        const anyCandidate = slots.find(
          (s) => (s.status === 'available' || s.status === 'selected') && s.supportsUnlimited
        );
        if (anyCandidate) {
          onChangeLevel(anyCandidate.level);
          onSelectSlot(anyCandidate);
        }
      }
    }
  };

  // Divide into left wing (B01-B06) and right wing (B07-B12)
  const leftWingSlots = currentSlots.slice(0, Math.ceil(currentSlots.length / 2));
  const rightWingSlots = currentSlots.slice(Math.ceil(currentSlots.length / 2));

  return (
    <div className="flex flex-col min-h-screen bg-[#101319] text-[#e1e2ea] relative pb-10">
      {/* Top App Header */}
      <header className="sticky top-0 w-full z-40 bg-[#0b0e13]/85 backdrop-blur-xl shadow-[0_1px_12px_rgba(0,0,0,0.5)] border-b border-white/5">
        <div className="h-16 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Go Back"
              onClick={() => onNavigate('parking-details')}
              className="w-11 h-11 rounded-full flex items-center justify-center bg-[#191c21] hover:bg-[#1d2025] text-[#e1e2ea] transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => onNavigate('journey')}>
              <div className="w-7 h-7 rounded-lg bg-[#00e5ff] flex items-center justify-center text-[#001f24] font-black text-xs">
                IQ
              </div>
              <h1 className="font-bold text-base text-[#e1e2ea] truncate">Spot Details</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="User Profile"
              onClick={() => onNavigate('my-bookings')}
              className="w-11 h-11 p-1 rounded-full flex items-center justify-center focus:outline-none hover:opacity-90 transition-opacity"
            >
              <img
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover ring-1 ring-[#849396]"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAGRvsXIOJDp9oMBinPRaixXzHoRoqvLlDWpVZaGVVMADqRr-5vz_r82-reMEib9yUk2-4rT1nm6hbCRc1wb53Rz0hFcOf7yE4RCEPC_rxo9cHpK1YFjqH0P67Uu6BMD5SMo2vPADXeL7Kl7h0jcdlswANDcMh0axJAwekG6K47JBGz-Ghj93w4E-EC_elrw7Jh3bYvhR6EJpl3zXQuNFIqvh6LZlQx34b8kQWDwUjFU1dh0yGF4Ydf5w"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Sub-Header & Level Selector */}
      <section className="px-4 pt-3 pb-2 bg-[#191c21] flex flex-col gap-2 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[#00e5ff] text-[18px]">near_me</span>
              <h2 className="font-bold text-base text-[#e1e2ea] truncate">Palace South Gate</h2>
            </div>
            <p className="text-xs text-[#bac9cc] flex items-center gap-1 mt-0.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#aff833] animate-pulse" />
              Level {activeLevel} • Closest to Elevator 2 & EV Wing
            </p>
          </div>
          <div className="flex items-center gap-1 bg-[#1d2025] px-2.5 py-1 rounded-full border border-white/5">
            <span className="material-symbols-outlined text-[#aff833] text-[16px]">local_parking</span>
            <span className="text-xs font-bold text-[#aff833]">{openSlotsCount} Open</span>
          </div>
        </div>

        {/* Segmented Level Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#1d2025] rounded-full" role="tablist">
          {(['B1', 'B2', 'B3'] as const).map((lvl) => {
            const isSelected = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeLevel(lvl)}
                className={`py-1.5 rounded-full text-xs transition-all font-semibold flex items-center justify-center gap-1 ${
                  isSelected
                    ? 'bg-[#00e5ff] text-[#001f24] font-extrabold shadow-md shadow-[#00e5ff]/20'
                    : 'text-[#bac9cc] hover:text-[#e1e2ea]'
                }`}
              >
                <span>Level {lvl}</span>
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#001f24]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Real-Time Color-Coded Status Legend */}
      <section className="px-4 py-2 bg-[#101319] border-b border-white/5">
        <div className="flex items-center justify-between overflow-x-auto py-1 gap-2 no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-full bg-[#191c21] border border-[#aff833]/20">
            <span className="w-2.5 h-2.5 rounded-full bg-[#aff833] shadow-[0_0_6px_#aff833]" />
            <span className="text-[10px] uppercase font-bold text-[#aff833]">AVAILABLE</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-full bg-[#191c21] border border-[#00e5ff]/30">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00e5ff] shadow-[0_0_6px_#00e5ff]" />
            <span className="text-[10px] uppercase font-bold text-[#00e5ff]">SELECTED</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-full bg-[#191c21] border border-[#ffb300]/20">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ffb300]" />
            <span className="text-[10px] uppercase font-bold text-[#ffb300]">RESERVED</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-full bg-[#191c21] border border-[#00e5ff]/30">
            <span className="text-[10px] uppercase font-extrabold text-[#00e5ff]">∞ FLEX ({openUnlimitedCount} open)</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-full bg-[#191c21] border border-[#ff5964]/20">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5964]" />
            <span className="text-[10px] uppercase font-bold text-[#ff5964]">OCCUPIED</span>
          </div>
        </div>
      </section>

      {/* Driveway & Interactive Bay Grid Blueprint (+ Sticky Summary Side Panel on Desktop) */}
      <div
        className={
          isDesktop
            ? 'flex-1 grid grid-cols-12 gap-6 max-w-6xl mx-auto w-full px-6 py-6 items-start'
            : 'flex-1 flex flex-col'
        }
      >
      <main className={isDesktop ? 'col-span-7 xl:col-span-8' : 'px-4 py-3 flex-1'}>
        {/* Directional Header */}
        <div className="flex items-center justify-between mb-2 px-1 text-[11px] text-[#bac9cc] font-semibold">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px] text-[#00e5ff]">north</span>
            RAMP INGRESS
          </span>
          <span>SPEED LIMIT: 10 KM/H</span>
          <span className="flex items-center gap-1 text-[#aff833]">
            LOBBY EAST
            <span className="material-symbols-outlined text-[14px]">east</span>
          </span>
        </div>

        {/* Parking Floor Visual Canvas */}
        <div className="relative bg-[#0b0e13] rounded-2xl p-3 overflow-hidden shadow-2xl border border-white/10">
          {/* Ambient Lane Glow */}
          <div className="absolute inset-x-1/2 -translate-x-1/2 top-0 bottom-0 w-24 bg-gradient-to-r from-transparent via-[#00e5ff]/[0.05] to-transparent pointer-events-none" />

          {/* Driveway Center striping */}
          <div className="absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-8 flex flex-col items-center justify-around pointer-events-none opacity-40">
            <span className="material-symbols-outlined text-[#00e5ff] text-[18px]">keyboard_double_arrow_up</span>
            <div className="w-0.5 h-6 bg-[#32353b]" />
            <span className="text-[9px] tracking-widest text-[#bac9cc] -rotate-90 py-4 uppercase font-bold select-none">
              Driveway
            </span>
            <div className="w-0.5 h-6 bg-[#32353b]" />
            <span className="material-symbols-outlined text-[#00e5ff] text-[18px]">keyboard_double_arrow_up</span>
          </div>

          {/* Left & Right Stalls Columns */}
          <div className="grid grid-cols-2 gap-6 relative z-10">
            {/* Left Wing Stalls */}
            <div className="flex flex-col gap-2.5">
              {leftWingSlots.map((slot) => (
                <SlotIndicator
                  key={slot.id}
                  slot={slot}
                  isSelected={selectedSlot.code === slot.code}
                  onSelect={onSelectSlot}
                  onToggleStatus={onToggleSlotStatus}
                  parkingMode={parkingMode}
                />
              ))}
            </div>

            {/* Right Wing Stalls */}
            <div className="flex flex-col gap-2.5">
              {rightWingSlots.map((slot) => (
                <SlotIndicator
                  key={slot.id}
                  slot={slot}
                  isSelected={selectedSlot.code === slot.code}
                  onSelect={onSelectSlot}
                  onToggleStatus={onToggleSlotStatus}
                  parkingMode={parkingMode}
                />
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Selected Slot Summary & Continue Action (Side Card on Desktop, Bottom Section on Mobile) */}
      <section
        className={
          isDesktop
            ? 'col-span-5 xl:col-span-4 sticky top-20 rounded-2xl bg-[#141820] border border-white/10 p-5 shadow-2xl'
            : 'w-full bg-[#101319] border-t border-[#272a30]/80 px-4 pt-5 pb-10 mt-6 shadow-2xl'
        }
      >
        <div className={isDesktop ? 'flex flex-col gap-4' : 'max-w-md mx-auto flex flex-col gap-3'}>
          {/* Top Row: Slot Info & Amenities */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-full bg-[#00e5ff] text-[#001f24] flex items-center justify-center font-black text-base shadow-md shadow-[#00e5ff]/20">
                {selectedSlot.code}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-[#e1e2ea]">
                    Slot {selectedSlot.code} • Level {selectedSlot.level}
                  </h3>
                  {selectedSlot.type === 'ev' && (
                    <span className="px-2 py-0.5 rounded-full bg-[#00e5ff]/20 text-[#00e5ff] text-[10px] font-extrabold uppercase">
                      ⚡ EV EQUIPPED
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#bac9cc] flex items-center gap-1 mt-0.5">
                  <span className="material-symbols-outlined text-[#00e5ff] text-[14px]">elevator</span>
                  {selectedSlot.distanceToLift || '15m from Lift Lobby • Covered Pillar Spot'}
                </p>
              </div>
            </div>
          </div>

          {/* AI Vehicle Fit Check Button (Host Bay Dimensions -> AI Clearance Check, Coming Soon) */}
          <div className="rounded-xl bg-[#161a24] border border-purple-400/30 p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00e5ff]/25 to-purple-500/30 border border-purple-400/40 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-purple-300">auto_awesome</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white truncate">AI Vehicle Fit Check</span>
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-400/30 text-[9px] font-extrabold uppercase">
                      Beta
                    </span>
                  </div>
                  <p className="text-[10px] text-[#849396] truncate">
                    Host Bay Spec: {bayDims.widthM}m W × {bayDims.depthM}m D × {bayDims.heightM}m H
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAiFitPreview((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-500/25 to-[#00e5ff]/20 hover:from-purple-500/35 hover:to-[#00e5ff]/30 border border-purple-400/40 text-purple-200 text-[11px] font-extrabold flex items-center gap-1 shrink-0 transition-all active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">smart_toy</span>
                <span>{showAiFitPreview ? 'Hide' : 'Check Fit'}</span>
              </button>
            </div>

            {showAiFitPreview && (
              <div className="rounded-lg bg-[#0d1017] border border-white/10 p-3 flex flex-col gap-2 text-[11px]">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-[#161a24] border border-white/5">
                    <div className="text-[9px] text-[#849396] uppercase font-bold">Bay Width</div>
                    <div className="text-xs font-black text-[#00e5ff]">{bayDims.widthM} m</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#161a24] border border-white/5">
                    <div className="text-[9px] text-[#849396] uppercase font-bold">Bay Depth</div>
                    <div className="text-xs font-black text-[#00e5ff]">{bayDims.depthM} m</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#161a24] border border-white/5">
                    <div className="text-[9px] text-[#849396] uppercase font-bold">Clearance</div>
                    <div className="text-xs font-black text-[#00e5ff]">{bayDims.heightM} m</div>
                  </div>
                </div>
                <div className="flex items-start gap-2 p-2 rounded-lg bg-purple-500/10 border border-purple-400/25 text-purple-200">
                  <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">construction</span>
                  <p className="leading-relaxed text-[10px]">
                    <strong>AI Fit Engine (Coming Soon):</strong> Will compare your vehicle dimensions against host-submitted slot width, depth, turning radius, and pillar clearance before booking.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Booking Mode Toggle: Fixed Time vs Unlimited Pay-As-You-Park */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#191c21] rounded-xl border border-white/5">
            <button
              type="button"
              onClick={() => handleModeSwitch('fixed')}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                !isUnlimited
                  ? 'bg-[#272a30] text-white border border-white/15 shadow-sm'
                  : 'text-[#849396] hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[16px] text-[#00e5ff]">schedule</span>
              <span>Fixed Time</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('unlimited')}
              className={`py-2 px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isUnlimited
                  ? 'bg-[#00e5ff]/20 text-[#00e5ff] border border-[#00e5ff]/50 shadow-[0_0_12px_rgba(0,229,255,0.2)]'
                  : 'text-[#849396] hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">all_inclusive</span>
              <span>Unlimited Stay</span>
            </button>
          </div>

          {/* Center Metric: Fixed Duration Stepper OR Unlimited Pay-As-You-Park Card */}
          {!isUnlimited ? (
            <div className="flex items-center justify-between bg-[#191c21] p-2.5 rounded-xl border border-white/5">
              <div className="flex flex-col">
                <span className="text-[10px] text-[#bac9cc] uppercase font-bold tracking-wider">PARKING DURATION</span>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex items-center bg-[#1d2025] rounded-full p-0.5 border border-white/5">
                    <button
                      type="button"
                      aria-label="Decrease Duration"
                      onClick={() => {
                        if (durationHours > 1) onUpdateDuration(durationHours - 1);
                      }}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[#e1e2ea] hover:bg-[#272a30] transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">remove</span>
                    </button>
                    <span className="px-3 text-xs font-bold text-[#c3f5ff]">
                      {durationHours} {durationHours === 1 ? 'Hour' : 'Hours'}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase Duration"
                      onClick={() => {
                        if (durationHours < 12) onUpdateDuration(durationHours + 1);
                      }}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[#e1e2ea] hover:bg-[#272a30] transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">add</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="text-right flex flex-col justify-center">
                <span className="text-[10px] text-[#bac9cc] uppercase font-bold tracking-wider">TOTAL ESTIMATE</span>
                <span className="text-xl text-[#aff833] font-black">₹{totalCost}</span>
                <span className="text-[10px] text-[#bac9cc]">
                  ₹{selectedSlot.ratePerHour} × {durationHours} {durationHours === 1 ? 'hr' : 'hrs'}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-[#0e1920] p-3.5 rounded-xl border border-[#00e5ff]/35 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#00e5ff] text-[18px]">all_inclusive</span>
                  <span className="text-xs font-extrabold text-[#00e5ff]">Open-Ended Pay-As-You-Park</span>
                </div>
                <span className="text-sm font-black text-[#aff833]">₹{selectedSlot.ratePerHour}/hr</span>
              </div>
              <p className="text-[11px] text-[#bac9cc] leading-relaxed">
                Not sure when you&apos;ll be back? Park freely with <strong className="text-white">no fixed end time</strong>. Your meter runs live per minute (₹{(selectedSlot.ratePerHour / 60).toFixed(2)}/min) and bills automatically on exit via ANPR / UPI AutoPay.
              </p>
              <div className="flex items-center gap-2 text-[10px] font-bold text-[#aff833]">
                <span>✓ ₹0 Upfront</span>
                <span>•</span>
                <span>✓ No Expiry Fines</span>
                <span>•</span>
                <span>✓ Leave Anytime</span>
              </div>
            </div>
          )}

          {/* Primary Action CTA */}
          {selectedSlotInvalidForUnlimited ? (
            <div className="p-3 rounded-xl bg-[#261d08] border border-[#ffb300]/40 text-xs text-[#ffb300] font-semibold text-center">
              Slot {selectedSlot.code} is Fixed-Time only. Pick a highlighted <strong>∞ FLEX</strong> bay (or switch level) for Unlimited Stay.
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('booking-confirmation')}
              className="w-full h-13 rounded-full bg-[#00e5ff] text-[#001f24] font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_4px_24px_rgba(0,229,255,0.35)] active:scale-[0.98] transition-all hover:brightness-110 cursor-pointer"
            >
              <span>
                {isUnlimited
                  ? `Continue with Unlimited Stay (₹${selectedSlot.ratePerHour}/hr)`
                  : `Continue to Booking (₹${totalCost})`}
              </span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
          )}

          {/* Trust & Hold Assurance */}
          <div className="flex items-center justify-center gap-1.5 pt-0.5">
            <span className="material-symbols-outlined text-[#aff833] text-[14px]">timer</span>
            <p className="text-[11px] text-[#bac9cc]">
              Slot {selectedSlot.code} held for <span className="text-[#aff833] font-bold">10:00 mins</span> upon clicking Continue
            </p>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
};
