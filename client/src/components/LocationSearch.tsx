import React, { useState, useEffect, useRef } from 'react';
import { Search, Navigation, MapPin, X } from 'lucide-react';

interface LocationSearchProps {
  onLocationSelect: (location: {
    latitude: number;
    longitude: number;
    address: string;
  }) => void;
  onGetCurrentLocation: () => void;
  isGettingLocation: boolean;
  initialAddress?: string;
}

interface SearchResult {
  address: string;
  latitude: number;
  longitude: number;
  type?: string;
}

const LocationSearch: React.FC<LocationSearchProps> = ({
  onLocationSelect,
  onGetCurrentLocation,
  isGettingLocation,
  initialAddress = ''
}) => {
  const [searchQuery, setSearchQuery] = useState(initialAddress);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Import the location service
  const searchPlaces = async (query: string): Promise<SearchResult[]> => {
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
  };

  useEffect(() => {
    setSearchQuery(initialAddress);
  }, [initialAddress]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (resultsRef.current && !resultsRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for search
    searchTimeoutRef.current = setTimeout(async () => {
      if (query.length >= 3) {
        setIsSearching(true);
        setShowResults(true);
        
        const results = await searchPlaces(query);
        setSearchResults(results);
        setIsSearching(false);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    }, 300);
  };

  const handleResultSelect = (result: SearchResult) => {
    setSearchQuery(result.address);
    setShowResults(false);
    onLocationSelect({
      latitude: result.latitude,
      longitude: result.longitude,
      address: result.address
    });
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowResults(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => {
                if (searchResults.length > 0) {
                  setShowResults(true);
                }
              }}
              placeholder="Search for a location or address..."
              className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Search Results */}
          {showResults && (
            <div
              ref={resultsRef}
              className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto"
            >
              {isSearching ? (
                <div className="p-4 text-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="text-sm text-gray-500 mt-2">Searching...</p>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="py-2">
                  {searchResults.map((result, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleResultSelect(result)}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                    >
                      <div className="flex items-start gap-3">
                        <MapPin className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 line-clamp-2">
                            {result.address}
                          </p>
                          {result.type && (
                            <p className="text-xs text-gray-500 capitalize">
                              {result.type.replace('_', ' ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : searchQuery.length >= 3 ? (
                <div className="p-4 text-center text-gray-500">
                  <p className="text-sm">No locations found</p>
                  <p className="text-xs">Try a different search term</p>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onGetCurrentLocation}
          disabled={isGettingLocation}
          className="px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
        >
          <Navigation className={`h-5 w-5 ${isGettingLocation ? 'animate-spin' : ''}`} />
          {isGettingLocation ? 'Getting...' : 'Use Current'}
        </button>
      </div>

      {searchQuery && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-2">
            <MapPin className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-blue-900">Selected Location</p>
              <p className="text-sm text-blue-700">{searchQuery}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationSearch;
