import { useState, useEffect, useCallback } from 'react';

export interface LiveCoordinates {
  lat: number;
  lng: number;
}

export interface LiveLocationState {
  coords: LiveCoordinates | null;
  area: string;
  city: string;
  state: string;
  displayCity: string;
  status: 'locating' | 'ready' | 'denied' | 'error';
  errorMessage: string | null;
  refreshLocation: () => void;
}

export function useLiveLocation(): LiveLocationState {
  const [coords, setCoords] = useState<LiveCoordinates | null>(null);
  const [area, setArea] = useState<string>('Current Location');
  const [city, setCity] = useState<string>('Locating...');
  const [stateName, setStateName] = useState<string>('');
  const [status, setStatus] = useState<'locating' | 'ready' | 'denied' | 'error'>('locating');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
        {
          headers: {
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) throw new Error('Reverse geocode failed');
      const data = await res.json();
      const addr = data.address || {};

      const resolvedArea =
        addr.suburb ||
        addr.neighbourhood ||
        addr.road ||
        addr.quarter ||
        addr.town ||
        addr.city_district ||
        'Your Area';

      const resolvedCity =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.county ||
        addr.state_district ||
        'Live Location';

      const resolvedState = addr.state || '';

      setArea(resolvedArea);
      setCity(resolvedCity);
      setStateName(resolvedState);
    } catch {
      setArea(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      setCity('Live GPS');
      setStateName('');
    }
  }, []);

  const fetchLocation = useCallback(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setStatus('error');
      setErrorMessage('Geolocation is not supported by this browser.');
      setCity('GPS Unavailable');
      return;
    }

    setStatus('locating');
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCoords({ lat, lng });
        setStatus('ready');
        reverseGeocode(lat, lng);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setErrorMessage('Location permission denied. Allow GPS access in your browser to find parking near you.');
          setCity('GPS Permission Needed');
        } else {
          setStatus('error');
          setErrorMessage('Could not acquire live GPS fix. Tap Retry GPS to try again.');
          setCity('Location Unavailable');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  }, [reverseGeocode]);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  const displayCity = stateName ? `${city}, ${stateName}` : city;

  return {
    coords,
    area,
    city,
    state: stateName,
    displayCity,
    status,
    errorMessage,
    refreshLocation: fetchLocation,
  };
}
