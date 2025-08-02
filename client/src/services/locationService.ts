interface LocationCoords {
  latitude: number;
  longitude: number;
}

interface GeocodeResult {
  address: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

class LocationService {
  private static instance: LocationService;

  public static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  /**
   * Get current location using browser's geolocation API
   */
  public async getCurrentLocation(): Promise<LocationCoords> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          let message = 'Unable to retrieve your location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location access denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Location information is unavailable';
              break;
            case error.TIMEOUT:
              message = 'Location request timed out';
              break;
          }
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  }

  /**
   * Reverse geocoding: Convert coordinates to address
   * Uses Nominatim (OpenStreetMap) API - free and no API key required
   */
  public async reverseGeocode(latitude: number, longitude: number): Promise<GeocodeResult> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`,
        {
          headers: {
            'User-Agent': 'CivicTrack/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Geocoding request failed');
      }

      const data = await response.json();
      
      if (!data || !data.display_name) {
        throw new Error('No address found for these coordinates');
      }

      // Parse the response to extract useful information
      const address = data.display_name;
      const addressComponents = data.address || {};

      return {
        address,
        city: addressComponents.city || addressComponents.town || addressComponents.village,
        state: addressComponents.state,
        country: addressComponents.country,
        postalCode: addressComponents.postcode
      };
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      // Fallback to coordinates if geocoding fails
      return {
        address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
        city: 'Unknown',
        state: 'Unknown',
        country: 'Unknown'
      };
    }
  }

  /**
   * Forward geocoding: Convert address to coordinates
   * Uses Nominatim (OpenStreetMap) API
   */
  public async forwardGeocode(address: string): Promise<LocationCoords[]> {
    try {
      const encodedAddress = encodeURIComponent(address);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=5&accept-language=en`,
        {
          headers: {
            'User-Agent': 'CivicTrack/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Geocoding request failed');
      }

      const data = await response.json();
      
      if (!data || data.length === 0) {
        throw new Error('No coordinates found for this address');
      }

      return data.map((result: any) => ({
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon)
      }));
    } catch (error) {
      console.error('Forward geocoding error:', error);
      throw error;
    }
  }

  /**
   * Search for places/addresses with suggestions
   */
  public async searchPlaces(query: string): Promise<Array<{
    address: string;
    latitude: number;
    longitude: number;
    type?: string;
  }>> {
    try {
      if (query.length < 3) {
        return [];
      }

      const encodedQuery = encodeURIComponent(query);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodedQuery}&limit=8&accept-language=en&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'CivicTrack/1.0'
          }
        }
      );

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      
      return data.map((result: any) => ({
        address: result.display_name,
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        type: result.type
      }));
    } catch (error) {
      console.error('Place search error:', error);
      return [];
    }
  }

  /**
   * Get address with better formatting for the user's country
   */
  public async getFormattedAddress(latitude: number, longitude: number): Promise<string> {
    const result = await this.reverseGeocode(latitude, longitude);
    
    // Try to create a more user-friendly format
    const parts = [];
    
    if (result.city) {
      parts.push(result.city);
    }
    
    if (result.state && result.state !== result.city) {
      parts.push(result.state);
    }
    
    if (result.country) {
      parts.push(result.country);
    }

    return parts.length > 0 ? parts.join(', ') : result.address;
  }
}

export default LocationService;
