import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import LocationService from '../services/locationService';

interface Location {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
}

interface LocationContextType {
  location: Location | null;
  isLoading: boolean;
  error: string | null;
  requestLocation: () => void;
  setLocation: (location: Location) => void;
  getCurrentLocation: () => Promise<Location | null>;
  getAddressFromCoords: (lat: number, lng: number) => Promise<string>;
  searchPlaces: (query: string) => Promise<Array<{
    address: string;
    latitude: number;
    longitude: number;
    type?: string;
  }>>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [location, setLocationState] = useState<Location | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locationService = LocationService.getInstance();

  const requestLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const coords = await locationService.getCurrentLocation();
      const address = await locationService.getFormattedAddress(coords.latitude, coords.longitude);
      
      setLocationState({
        latitude: coords.latitude,
        longitude: coords.longitude,
        address
      });
    } catch (err: any) {
      setError(err.message || 'Unable to retrieve your location.');
    } finally {
      setIsLoading(false);
    }
  };

  const setLocation = (newLocation: Location) => {
    setLocationState(newLocation);
  };

  const getCurrentLocation = async (): Promise<Location | null> => {
    try {
      const coords = await locationService.getCurrentLocation();
      const address = await locationService.getFormattedAddress(coords.latitude, coords.longitude);
      
      const newLocation = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        address
      };
      
      setLocationState(newLocation);
      return newLocation;
    } catch (err: any) {
      throw new Error(err.message || 'Unable to retrieve your location.');
    }
  };

  const getAddressFromCoords = async (lat: number, lng: number): Promise<string> => {
    try {
      return await locationService.getFormattedAddress(lat, lng);
    } catch (error) {
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  };

  const searchPlaces = async (query: string) => {
    try {
      return await locationService.searchPlaces(query);
    } catch (error) {
      return [];
    }
  };

  useEffect(() => {
    // Auto-request location on mount (optional)
    // requestLocation();
  }, []);

  const value: LocationContextType = {
    location,
    isLoading,
    error,
    requestLocation,
    setLocation,
    getCurrentLocation,
    getAddressFromCoords,
    searchPlaces
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};

export const useLocation = (): LocationContextType => {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};
