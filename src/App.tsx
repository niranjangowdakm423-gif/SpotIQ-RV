/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ScreenId, Booking, Vehicle } from './types.ts';
import {
  ParkingSlot,
  countAvailableSlots,
} from './utils/parkingRules.ts';
import {
  INITIAL_SLOTS_B1,
  INITIAL_SLOTS_B2,
  INITIAL_SLOTS_B3,
  INITIAL_BOOKINGS,
  INITIAL_VEHICLES,
} from './data/mockData.ts';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { DesktopSidebar } from './components/DesktopSidebar.tsx';
import { useDeviceMode } from './hooks/useDeviceMode.ts';
import { AuthScreen, UserRole } from './screens/AuthScreen.tsx';
import { RenterDashboard } from './screens/RenterDashboard.tsx';
import { ConnectedJourneyFlow } from './screens/ConnectedJourneyFlow.tsx';
import { SelectParkingSlot } from './screens/SelectParkingSlot.tsx';
import { ParkingDetails } from './screens/ParkingDetails.tsx';
import { BookingConfirmation } from './screens/BookingConfirmation.tsx';
import { ActiveParkingJourney } from './screens/ActiveParkingJourney.tsx';
import { MyBookings } from './screens/MyBookings.tsx';
import { UnifiedDriverCompanion } from './screens/UnifiedDriverCompanion.tsx';

export default function App() {
  // Automatically detect user hardware (Laptop/Desktop vs Mobile)
  const { isDesktop, hardwareLabel, modeOverride, setModeOverride } = useDeviceMode();

  // Opens into Sign-In Page (adapts automatically to Desktop split-screen or Native Mobile)
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('auth-driver');
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role: UserRole } | null>({
    name: 'Alex Smith',
    email: 'driver.alex@gmail.com',
    role: 'driver',
  });
  const [activeLevel, setActiveLevel] = useState<'B1' | 'B2' | 'B3'>('B2');
  const [allSlots, setAllSlots] = useState<ParkingSlot[]>([
    ...INITIAL_SLOTS_B1,
    ...INITIAL_SLOTS_B2,
    ...INITIAL_SLOTS_B3,
  ]);
  const [durationHours, setDurationHours] = useState<number>(2);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [liveToast, setLiveToast] = useState<{ message: string; type: 'available' | 'occupied' } | null>(null);

  // Selected slot (defaults to B04)
  const defaultB04 =
    allSlots.find((s) => s.code === 'B04') ||
    allSlots.find((s) => s.status === 'selected') ||
    allSlots[0];
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot>(defaultB04);

  // Level-filtered slots
  const levelSlots = allSlots.filter((s) => s.level === activeLevel);
  const availableCount = countAvailableSlots(levelSlots);

  // Real-Time Sensor Telemetry Simulation Trigger
  const handleSimulateSensorChange = () => {
    // Pick a candidate slot on the active level that isn't the currently selected slot
    const candidates = levelSlots.filter((s) => s.code !== selectedSlot.code);
    if (candidates.length === 0) return;

    const randomIndex = Math.floor(Math.random() * candidates.length);
    const targetSlot = candidates[randomIndex];
    const willBeAvailable = targetSlot.status !== 'available';

    const newStatus = willBeAvailable ? 'available' : 'occupied';
    const plate = willBeAvailable ? undefined : `KA-09-RT-${Math.floor(1000 + Math.random() * 9000)}`;

    setAllSlots((prev) =>
      prev.map((slot) => {
        if (slot.id === targetSlot.id) {
          return {
            ...slot,
            status: newStatus,
            vehiclePlate: plate,
          };
        }
        return slot;
      })
    );

    setLiveToast({
      message: willBeAvailable
        ? `IoT Sensor: Slot ${targetSlot.code} (Level ${targetSlot.level}) is now VACANT (Green Indicator)`
        : `IoT Sensor: Vehicle parked at Slot ${targetSlot.code} - now OCCUPIED (Red Indicator)`,
      type: willBeAvailable ? 'available' : 'occupied',
    });

    setTimeout(() => {
      setLiveToast(null);
    }, 3800);
  };

  // Direct slot status toggle (for testing/evaluating green/red indicator)
  const handleToggleSlotStatus = (slotId: string) => {
    setAllSlots((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          const nextStatus = slot.status === 'available' ? 'occupied' : 'available';
          const plate = nextStatus === 'occupied' ? 'KA-09-EA-2091' : undefined;
          return {
            ...slot,
            status: nextStatus,
            vehiclePlate: plate,
          };
        }
        return slot;
      })
    );
  };

  const handleSelectSlot = (slot: ParkingSlot) => {
    setSelectedSlot(slot);
    setAllSlots((prev) =>
      prev.map((s) => {
        if (s.id === slot.id) {
          return { ...s, status: 'selected' };
        }
        if (s.status === 'selected') {
          return { ...s, status: 'available' };
        }
        return s;
      })
    );
  };

  const handleConfirmBooking = (vehicle: Vehicle, total: number) => {
    const newBooking: Booking = {
      id: `book-${Date.now()}`,
      passId: 'SPQ-MY-89241',
      facilityName: 'Palace South Gate Multi-Level',
      facilityAddress: 'Bangalore-Nilgiri Rd, Mysuru',
      slotCode: selectedSlot.code,
      level: `Level ${selectedSlot.level}`,
      vehicle,
      startTime: 'Today, 02:30 PM',
      endTime: '04:30 PM',
      durationHours,
      totalAmount: total,
      paymentMethod: 'UPI / Google Pay',
      status: 'active',
      dateLabel: 'Today',
    };
    setBookings((prev) => [newBooking, ...prev]);
  };

  // Smooth scroll to top when switching screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentScreen]);

  const isAuthScreen = currentScreen === 'auth-driver' || currentScreen === 'auth-renter';
  const showDesktopSidebar = isDesktop && !isAuthScreen;
  const showMobileBottomNav =
    !isDesktop &&
    currentScreen !== 'auth-driver' &&
    currentScreen !== 'auth-renter' &&
    currentScreen !== 'parking-details' &&
    currentScreen !== 'slot-select' &&
    currentScreen !== 'booking-confirmation';

  return (
    <div className={`flex ${showDesktopSidebar ? 'flex-row' : 'flex-col'} min-h-[100dvh] bg-[#080B10] text-[#e1e2ea] antialiased selection:bg-[#00e5ff] selection:text-[#001f24] touch-scroll`}>
      {/* Floating Return-to-Desktop pill if user manually switched to Mobile preview on a Laptop */}
      {!isDesktop && modeOverride === 'mobile' && (
        <button
          type="button"
          onClick={() => setModeOverride('auto')}
          className="fixed top-3 right-3 z-[60] px-3 py-1.5 rounded-full bg-[#00e5ff] text-[#001f24] text-xs font-extrabold shadow-[0_0_18px_rgba(0,229,255,0.45)] flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px]">laptop_mac</span>
          <span>Desktop Mode</span>
        </button>
      )}

      {/* Real-time Sensor Feedback Toast */}
      {liveToast && (
        <div
          className={`fixed top-4 left-4 right-4 max-w-md mx-auto z-50 p-3 rounded-2xl shadow-2xl flex items-center justify-between border text-xs font-bold transition-all duration-300 backdrop-blur-xl animate-slide-down ${
            liveToast.type === 'available'
              ? 'bg-[#121f00]/95 text-[#aff833] border-[#aff833]/50 shadow-[0_0_20px_rgba(175,248,51,0.3)]'
              : 'bg-[#281418]/95 text-[#ff5964] border-[#ff5964]/50 shadow-[0_0_20px_rgba(255,89,100,0.3)]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                liveToast.type === 'available' ? 'bg-[#aff833] animate-ping' : 'bg-[#ff5964]'
              }`}
            />
            <span>{liveToast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            className="p-1 hover:opacity-75 text-current"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {/* Desktop Left Sidebar Navigation (Auto-enabled on Laptop/Desktop hardware) */}
      {showDesktopSidebar && (
        <DesktopSidebar
          currentScreen={currentScreen}
          onNavigate={setCurrentScreen}
          activeBookingsCount={bookings.filter((b) => b.status === 'active').length}
          availableCount={availableCount}
          totalCount={levelSlots.length}
          onSimulateSensorChange={handleSimulateSensorChange}
          userName={currentUser?.name || 'Alex Smith'}
          userRole={currentUser?.role || 'driver'}
          hardwareLabel={hardwareLabel}
          modeOverride={modeOverride}
          onChangeModeOverride={setModeOverride}
        />
      )}

      {/* Screen Render Viewport (Full-width responsive on Desktop/Laptop; Native mobile frame on Mobile) */}
      <div
        className={`flex-1 flex flex-col w-full min-w-0 ${
          isDesktop
            ? 'max-w-none'
            : 'max-w-md mx-auto shadow-2xl border-x border-white/5'
        } min-h-[100dvh] relative bg-[#080B10]`}
      >
        {/* 1 & 2. Driver / Space Host Sign In (Desktop Split-Screen on Laptop; Native Full-Screen on Mobile) */}
        {isAuthScreen && (
          isDesktop ? (
            <div className="flex-1 grid grid-cols-12 min-h-screen w-full bg-[#080B10]">
              {/* Left Desktop Hero Panel */}
              <div className="col-span-6 xl:col-span-7 relative overflow-hidden flex flex-col justify-between p-10 xl:p-14 border-r border-white/10 bg-gradient-to-br from-[#0b1016] via-[#080B10] to-[#0c1412]">
                <div
                  className="absolute inset-0 pointer-events-none opacity-20"
                  style={{
                    backgroundImage: 'radial-gradient(#00e5ff 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                  }}
                />
                <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#00e5ff]/15 rounded-full blur-[120px] pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#aff833]/10 rounded-full blur-[120px] pointer-events-none" />

                {/* Top Brand + Hardware Badge */}
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#00e5ff] flex items-center justify-center text-[#001f24] font-black text-lg shadow-[0_0_24px_rgba(0,229,255,0.45)]">
                      IQ
                    </div>
                    <div>
                      <div className="font-black text-2xl tracking-tight text-white leading-none">SpotIQ</div>
                      <div className="text-[11px] font-bold uppercase tracking-widest text-[#00e5ff] mt-1">
                        Mysuru Smart City Grid
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#141820] border border-white/10 text-xs font-semibold text-[#bac9cc]">
                    <span className="material-symbols-outlined text-[16px] text-[#00e5ff]">laptop_mac</span>
                    <span>Desktop Mode • {hardwareLabel}</span>
                  </div>
                </div>

                {/* Center Marketing Copy */}
                <div className="relative z-10 max-w-xl my-10">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#aff833]/15 border border-[#aff833]/30 text-[#aff833] text-xs font-extrabold uppercase tracking-wider mb-5">
                    <span className="w-2 h-2 rounded-full bg-[#aff833] animate-ping" />
                    Live Ultrasonic & ANPR Telemetry
                  </span>
                  <h2 className="text-4xl xl:text-5xl font-black tracking-tight text-white leading-[1.1]">
                    Smart Parking & Connected Driver Portal
                  </h2>
                  <p className="text-base text-[#bac9cc] mt-4 leading-relaxed">
                    Discover live open bays across Mysuru Palace MLCP, Devaraja Market, and Suburban Plaza. Reserve EV fast-charging slots, navigate with Google Maps, and pass ANPR gates seamlessly.
                  </p>

                  {/* Live Stats Grid */}
                  <div className="grid grid-cols-3 gap-4 mt-8">
                    <div className="rounded-2xl bg-[#11151d]/90 border border-white/10 p-4">
                      <div className="text-2xl font-black text-[#aff833]">{availableCount + 33}</div>
                      <div className="text-xs text-[#849396] mt-1 font-semibold">Live Open Stalls</div>
                    </div>
                    <div className="rounded-2xl bg-[#11151d]/90 border border-white/10 p-4">
                      <div className="text-2xl font-black text-[#00e5ff]">60kW</div>
                      <div className="text-xs text-[#849396] mt-1 font-semibold">CCS2 EV Chargers</div>
                    </div>
                    <div className="rounded-2xl bg-[#11151d]/90 border border-white/10 p-4">
                      <div className="text-2xl font-black text-white">₹20+</div>
                      <div className="text-xs text-[#849396] mt-1 font-semibold">Hourly City Rates</div>
                    </div>
                  </div>
                </div>

                {/* Bottom Quick Enter */}
                <div className="relative z-10 flex items-center justify-between text-xs text-[#849396] border-t border-white/10 pt-5">
                  <span>Connected to Mysuru Smart City IoT & Google Maps</span>
                  <button
                    type="button"
                    onClick={() => setCurrentScreen('journey')}
                    className="text-[#00e5ff] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Explore Live Map</span>
                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                  </button>
                </div>
              </div>

              {/* Right Auth Card Panel */}
              <div className="col-span-6 xl:col-span-5 flex items-center justify-center p-8 bg-[#080B10]">
                <div className="w-full max-w-md rounded-3xl overflow-hidden border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.75)] bg-[#0c0e0d]">
                  <AuthScreen
                    initialRole={currentScreen === 'auth-renter' ? 'renter' : 'driver'}
                    initialView="signin"
                    onNavigate={setCurrentScreen}
                    onLoginSuccess={(user) => {
                      setCurrentUser(user);
                      setCurrentScreen(user.role === 'renter' ? 'renter-dashboard' : 'journey');
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full flex-1 flex flex-col bg-[#0c0e0d]">
              <AuthScreen
                initialRole={currentScreen === 'auth-renter' ? 'renter' : 'driver'}
                initialView="signin"
                onNavigate={setCurrentScreen}
                onLoginSuccess={(user) => {
                  setCurrentUser(user);
                  setCurrentScreen(user.role === 'renter' ? 'renter-dashboard' : 'journey');
                }}
              />
            </div>
          )
        )}

        {/* 3. Space Host / Renter Portal Dashboard */}
        {currentScreen === 'renter-dashboard' && (
          <div className={isDesktop ? 'w-full max-w-5xl mx-auto flex-1 flex flex-col' : 'contents'}>
            <RenterDashboard
              onNavigate={setCurrentScreen}
              userName={currentUser?.name || 'Sarah Jenkins'}
            />
          </div>
        )}

        {/* 4. Connected Journey & Map (Side-by-side Split on Desktop; Ola/Uber Map on Mobile) */}
        {currentScreen === 'journey' && (
          <ConnectedJourneyFlow
            onNavigate={setCurrentScreen}
            slots={levelSlots}
            availableSlotsCount={availableCount}
            isDesktop={isDesktop}
          />
        )}

        {/* 5. Select Parking Slot Floor Plan */}
        {currentScreen === 'slot-select' && (
          <SelectParkingSlot
            onNavigate={setCurrentScreen}
            slots={allSlots}
            selectedSlot={selectedSlot}
            onSelectSlot={handleSelectSlot}
            onToggleSlotStatus={handleToggleSlotStatus}
            durationHours={durationHours}
            onUpdateDuration={setDurationHours}
            activeLevel={activeLevel}
            onChangeLevel={setActiveLevel}
            isDesktop={isDesktop}
          />
        )}

        {/* 6. Facility Parking Details */}
        {currentScreen === 'parking-details' && (
          <div className={isDesktop ? 'w-full max-w-5xl mx-auto flex-1 flex flex-col' : 'contents'}>
            <ParkingDetails
              onNavigate={setCurrentScreen}
              availableCount={availableCount}
            />
          </div>
        )}

        {/* 7. Fast Checkout & Booking Confirmation */}
        {currentScreen === 'booking-confirmation' && (
          <div className={isDesktop ? 'w-full max-w-4xl mx-auto flex-1 flex flex-col' : 'contents'}>
            <BookingConfirmation
              onNavigate={setCurrentScreen}
              selectedSlot={selectedSlot}
              durationHours={durationHours}
              onConfirmBooking={handleConfirmBooking}
            />
          </div>
        )}

        {/* 8. Active Parking Journey & FastPass */}
        {currentScreen === 'active-journey' && (
          <div className={isDesktop ? 'w-full max-w-5xl mx-auto flex-1 flex flex-col' : 'contents'}>
            <ActiveParkingJourney
              onNavigate={setCurrentScreen}
              selectedSlot={selectedSlot}
            />
          </div>
        )}

        {/* 9. My Bookings & Historical Receipts */}
        {currentScreen === 'my-bookings' && (
          <div className={isDesktop ? 'w-full max-w-5xl mx-auto flex-1 flex flex-col' : 'contents'}>
            <MyBookings
              onNavigate={setCurrentScreen}
              bookings={bookings}
            />
          </div>
        )}

        {/* 10. Unified Driver Telemetry Companion */}
        {currentScreen === 'driver-companion' && (
          <div className={isDesktop ? 'w-full max-w-5xl mx-auto flex-1 flex flex-col' : 'contents'}>
            <UnifiedDriverCompanion
              onNavigate={setCurrentScreen}
              selectedSlot={selectedSlot}
            />
          </div>
        )}

        {/* Persistent Native Mobile Bottom Navigation Bar (Mobile Mode only) */}
        {showMobileBottomNav && (
          <MobileBottomNav
            currentScreen={currentScreen}
            onNavigate={setCurrentScreen}
            activeBookingsCount={bookings.filter((b) => b.status === 'active').length}
          />
        )}
      </div>
    </div>
  );
}
