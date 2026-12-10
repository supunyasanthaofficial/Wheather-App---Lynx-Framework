import { useCallback, useEffect, useRef, useState } from '@lynx-js/react';

import { SECURITY_LIMITS, sanitizeSearchQuery } from '../config/security.js';
import { PRESET_CITIES, searchCities } from '../services/weatherApi.js';
import type { CityLocation } from '../types/weather.js';

const SEARCH_DEBOUNCE_MS = 300;

interface CitySearchModalProps {
  visible: boolean;
  activeCity: CityLocation;
  savedCities: CityLocation[];
  locating?: boolean;
  onSelectCity: (city: CityLocation) => void;
  onToggleSaveCity: (city: CityLocation) => void;
  onDetectLocation: () => void;
  onClose: () => void;
}

export function CitySearchModal({
  visible,
  activeCity,
  savedCities,
  locating = false,
  onSelectCity,
  onToggleSaveCity,
  onDetectLocation,
  onClose,
}: CitySearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>(PRESET_CITIES);
  const [searching, setSearching] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (text: string) => {
    const cleaned = sanitizeSearchQuery(text);
    if (!cleaned) {
      setResults(PRESET_CITIES);
      setSearching(false);
      return;
    }

    abortRef.current?.abort();
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    abortRef.current = controller;

    setSearching(true);
    try {
      const found = await searchCities(cleaned, {
        signal: controller?.signal,
      });
      if (!controller?.signal.aborted) {
        setResults(found);
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setResults(PRESET_CITIES);
      }
    } finally {
      if (!controller?.signal.aborted) {
        setSearching(false);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      abortRef.current?.abort();
    };
  }, []);

  if (!visible) {
    return null;
  }

  const handleInput = (e: { detail: { value: string } }) => {
    const next = e.detail.value.slice(0, SECURITY_LIMITS.maxSearchQueryLength);
    setQuery(next);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!sanitizeSearchQuery(next)) {
      abortRef.current?.abort();
      setResults(PRESET_CITIES);
      setSearching(false);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      void runSearch(next);
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleConfirm = (e: { detail: { value: string } }) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    void runSearch(e.detail.value);
  };

  const isSaved = (city: CityLocation) =>
    savedCities.some((item) => item.id === city.id);

  return (
    <view className="ModalOverlay">
      <view className="ModalCard3D">
        <view className="ModalHeader">
          <text className="ModalTitle">Locations</text>
          <view className="ModalCloseBtn" bindtap={onClose}>
            <text className="ModalCloseText">Done</text>
          </view>
        </view>

        <view className="SearchBarRow">
          <input
            className="SearchInput"
            placeholder="Search city (e.g. Paris, Cairo, Seoul)..."
            confirm-type="search"
            default-value={query}
            bindinput={handleInput}
            bindconfirm={handleConfirm}
          />
          <view className="SearchGoBtn" bindtap={() => void runSearch(query)}>
            <text className="SearchGoText">
              {searching ? '...' : 'Search'}
            </text>
          </view>
        </view>

        <view
          className="UseLocationBtn3D"
          bindtap={() => {
            onDetectLocation();
            onClose();
          }}
        >
          <text className="UseLocationBtn3D-text">
            {locating ? 'Detecting location...' : '📍 Use My Real Location'}
          </text>
        </view>

        <scroll-view className="ModalList" scroll-orientation="vertical">
          <text className="ModalSectionLabel">SAVED CITIES</text>
          {savedCities.map((city) => {
            const active = city.id === activeCity.id;
            return (
              <view
                key={`saved-${city.id}`}
                className={`CityRow3D ${active ? 'CityRow3D--active' : ''}`}
                bindtap={() => {
                  onSelectCity(city);
                  onClose();
                }}
              >
                <view className="CityRow3D-info">
                  <text className="CityRow3D-name">{city.name}</text>
                  <text className="CityRow3D-meta">
                    {city.admin1 ? `${city.admin1}, ` : ''}
                    {city.country}
                  </text>
                </view>
                <view
                  className="CityRow3D-starBtn"
                  bindtap={(ev) => {
                    ev.stopPropagation?.();
                    onToggleSaveCity(city);
                  }}
                >
                  <text className="CityRow3D-star">★</text>
                </view>
              </view>
            );
          })}

          <text className="ModalSectionLabel">SEARCH RESULTS</text>
          {results.map((city) => {
            const active = city.id === activeCity.id;
            const saved = isSaved(city);
            return (
              <view
                key={`res-${city.id}`}
                className={`CityRow3D ${active ? 'CityRow3D--active' : ''}`}
                bindtap={() => {
                  onSelectCity(city);
                  onClose();
                }}
              >
                <view className="CityRow3D-info">
                  <text className="CityRow3D-name">{city.name}</text>
                  <text className="CityRow3D-meta">
                    {city.admin1 ? `${city.admin1}, ` : ''}
                    {city.country}
                  </text>
                </view>
                <view
                  className="CityRow3D-starBtn"
                  bindtap={(ev) => {
                    ev.stopPropagation?.();
                    onToggleSaveCity(city);
                  }}
                >
                  <text className="CityRow3D-star">{saved ? '★' : '☆'}</text>
                </view>
              </view>
            );
          })}
        </scroll-view>
      </view>
    </view>
  );
}
