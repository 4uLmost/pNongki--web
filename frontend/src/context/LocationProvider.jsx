import { useCallback, useState } from 'react';
import {
  DEFAULT_USER_LOCATION,
  loadStoredUserLocation,
  saveStoredUserLocation,
} from '../lib/location';
import { LocationContext } from './LocationContext';

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(loadStoredUserLocation);

  const setLocation = useCallback((nextLocation) => {
    const saved = saveStoredUserLocation(nextLocation);
    setLocationState(saved);
    return saved;
  }, []);

  const resetLocation = useCallback(() => {
    const saved = saveStoredUserLocation(DEFAULT_USER_LOCATION);
    setLocationState(saved);
    return saved;
  }, []);

  return (
    <LocationContext.Provider value={{ location, setLocation, resetLocation }}>
      {children}
    </LocationContext.Provider>
  );
}
