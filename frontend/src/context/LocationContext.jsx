import { createContext } from 'react';
import { DEFAULT_USER_LOCATION } from '../lib/location';

export const LocationContext = createContext({
  location: DEFAULT_USER_LOCATION,
  setLocation: () => {},
  resetLocation: () => {},
});
