import { useLanguage } from '../../i18n/LanguageContext';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin, MapPinOff } from 'lucide-react';
import ErrorMessage from '../common/ErrorMessage';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';

const DEFAULT_CENTER = {
  lat: 11.1271,
  lng: 78.6569,
};

function LocationSearch({ onPlaceSelect }) {
  const { t, language } = useLanguage();
  const map = useMap();
  const placesLibrary = useMapsLibrary('places');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!map || !placesLibrary || !containerRef.current) return;

    const autocomplete =
      new placesLibrary.PlaceAutocompleteElement();
      
    autocomplete.classList.add('custom-autocomplete');

    autocomplete.includedRegionCodes = ['in'];

    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(autocomplete);

    const handleSelect = async ({ placePrediction }) => {
      if (!placePrediction) return;

      const place = placePrediction.toPlace();

      await place.fetchFields({
        fields: [
          'displayName',
          'formattedAddress',
          'location',
          'viewport',
        ],
      });

      if (!place.location) return;

      const lat = place.location.lat();
      const lng = place.location.lng();

      if (place.viewport) {
        map.fitBounds(place.viewport);
      } else {
        map.setCenter({ lat, lng });
        map.setZoom(17);
      }

      onPlaceSelect({
        lat,
        lng,
        address: place.formattedAddress || '',
      });
    };

    autocomplete.addEventListener('gmp-select', handleSelect);

    return () => {
      autocomplete.removeEventListener(
        'gmp-select',
        handleSelect
      );

      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [map, placesLibrary, onPlaceSelect]);

  useEffect(() => {
    const autocomplete = containerRef.current?.firstElementChild;
    if (autocomplete) {
      autocomplete.placeholder = t('Search location in India...');
      autocomplete.requestedLanguage = language;
    }
  }, [map, placesLibrary, onPlaceSelect, t, language]);

  return (
    <div ref={containerRef} className="complaint-map-search" />
  );
}

function ReverseGeocoder({ position, onAddressFound, onLocationDetailsDetected }) {
  const geocodingLibrary = useMapsLibrary('geocoding');

  const onAddressFoundRef = useRef(onAddressFound);
  const onLocationDetailsDetectedRef = useRef(onLocationDetailsDetected);

  useEffect(() => {
    onAddressFoundRef.current = onAddressFound;
  }, [onAddressFound]);

  useEffect(() => {
    onLocationDetailsDetectedRef.current = onLocationDetailsDetected;
  }, [onLocationDetailsDetected]);

  const lat = position?.lat;
  const lng = position?.lng;

  useEffect(() => {
    if (!geocodingLibrary || lat == null || lng == null) {
      return;
    }

    let cancelled = false;

    const geocoder = new geocodingLibrary.Geocoder();

    const reverseGeocode = async () => {
      try {
        console.log('Reverse geocoding:', { lat, lng });

        const response = await geocoder.geocode({
          location: {
            lat: Number(lat),
            lng: Number(lng),
          },
          region: 'IN',
          // District lookup expects the canonical English name.
          language: 'en',
        });

        if (cancelled) return;

        if (response.results?.length > 0) {
          const result = response.results[0];
          
          let district = '';
          let taluk = '';
          let localBody = '';
          let revenueDivision = ''; // Rarely provided by Google Maps directly

          result.address_components?.forEach(component => {
            const types = component.types;
            if (types.includes('administrative_area_level_3')) {
              district = component.long_name;
            }
            if (types.includes('sublocality') || types.includes('sublocality_level_1')) {
              taluk = component.long_name;
            }
            if (types.includes('locality')) {
              localBody = component.long_name;
            }
          });

          // Sometimes admin_area_level_3 is actually the Taluk, and level_2 is the District.
          // Let's refine based on standard India Google Maps structure:
          result.address_components?.forEach(component => {
             if (component.types.includes('administrative_area_level_2')) {
               district = component.long_name;
             }
             if (component.types.includes('administrative_area_level_3')) {
               taluk = component.long_name;
             }
          });

          console.log('Detected Locations:', { district, taluk, localBody });

          if (onLocationDetailsDetectedRef.current) {
             onLocationDetailsDetectedRef.current({
                district,
                taluk,
                localBody,
                revenueDivision
             });
          }

    console.log('Formatted address:', result.formatted_address);
    console.table(
  result.address_components.map(component => ({
    name: component.long_name,
    types: component.types.join(', ')
  }))
);

    const address = result.formatted_address;

    onAddressFoundRef.current(address);
}
        else {
          console.warn('No address found');

          onAddressFoundRef.current('');
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Reverse geocoding failed:', error);
          onAddressFoundRef.current('');
        }
      }
    };

    reverseGeocode();

    return () => {
      cancelled = true;
    };
  }, [geocodingLibrary, lat, lng]);

  return null;
}

function MapContent({ position, onLocationChange, onAddressFound, onLocationDetailsDetected }) {
  const { t } = useLanguage();
  const map = useMap();

  const handleMapClick = useCallback(
    (event) => {
      if (!event.detail?.latLng) return;

      const lat = event.detail.latLng.lat();
      const lng = event.detail.latLng.lng();

      const location = {
        lat,
        lng,
      };

      onLocationChange(location);

      map?.panTo(location);
    },
    [map, onLocationChange]
  );

  useEffect(() => {
    if (map && position) {
      map.panTo(position);
      if (map.getZoom() < 15) {
        map.setZoom(16);
      }
    }
  }, [map, position]);

  return (
    <div className="complaint-map-viewport">
      <Map
        defaultCenter={DEFAULT_CENTER}
        defaultZoom={7}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        disableDefaultUI={false}
        onClick={handleMapClick}
        style={{
          width: '100%',
          height: '100%',
        }}
      >
        {position && (
          <AdvancedMarker
            position={position}
            title={t('Complaint Location')}
            draggable={true}
            onDragEnd={(event) => {
              const latLng = event.latLng;

              if (!latLng) return;

              const lat = latLng.lat();
              const lng = latLng.lng();

              onLocationChange({
                lat,
                lng,
              });
            }}
          />
        )}
      </Map>

      <ReverseGeocoder
        position={position}
        onAddressFound={onAddressFound}
        onLocationDetailsDetected={onLocationDetailsDetected}
      />
    </div>
  );
}

const ComplaintLocationMap = ({
  latitude,
  longitude,
  onLocationChange,
  onAddressChange,
  onLocationDetailsDetected,
}) => {
  const { t, language } = useLanguage();
  const mapLanguage = useRef(language);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [position, setPosition] = useState(
    latitude && longitude
      ? {
          lat: Number(latitude),
          lng: Number(longitude),
        }
      : null
  );

  useEffect(() => {
    if (latitude && longitude) {
      setPosition({
        lat: Number(latitude),
        lng: Number(longitude),
      });
    }
  }, [latitude, longitude]);

  const handleLocationChange = useCallback(
    (location) => {
      setPosition({
        lat: location.lat,
        lng: location.lng,
      });

      onLocationChange(location);

      if (location.address) {
        onAddressChange?.(location.address);
      }
    },
    [onLocationChange, onAddressChange]
  );

  const handleAddressFound = useCallback(
    (address) => {
      if (onAddressChange) {
        onAddressChange(address);
      }
    },
    [onAddressChange]
  );

  const handleUseMyLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is unavailable in this browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (location) => {
        setIsLocating(false);
        const lat = location.coords.latitude;
        const lng = location.coords.longitude;

        handleLocationChange({
          lat,
          lng,
          address: '',
        });
      },
      (error) => {
        setIsLocating(false);

        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Location permission was denied.');
            break;

          case error.POSITION_UNAVAILABLE:
            setLocationError('Unable to determine your current location.');
            break;

          case error.TIMEOUT:
            setLocationError('Location request timed out.');
            break;

          default:
            setLocationError('Unable to get your current location.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  return (
    <div className="complaint-map">
      {apiKey && !mapUnavailable ? (
        <APIProvider apiKey={apiKey} language={mapLanguage.current} libraries={['places', 'geocoding']} onError={() => setMapUnavailable(true)}>
          <LocationSearch onPlaceSelect={handleLocationChange} />
          <MapContent
            position={position}
            onLocationChange={handleLocationChange}
            onAddressFound={handleAddressFound}
            onLocationDetailsDetected={onLocationDetailsDetected}
          />
        </APIProvider>
      ) : (
        <div className="complaint-map-unavailable" role="status">
          <MapPinOff size={20} aria-hidden="true" />
          <div><strong>{t('Map unavailable')}</strong><p>{t('You can enter the district and address manually.')}</p></div>
        </div>
      )}
      {apiKey && (
        <button type="button" className="btn btn-outline complaint-map-locate" onClick={handleUseMyLocation} disabled={isLocating}>
          <LocateFixed size={18} aria-hidden="true" /> {isLocating ? t('Finding your location…') : t('Use my current location')}
        </button>
      )}
      <ErrorMessage message={locationError} />
      {position && (
        <div className="complaint-map-selection" role="status">
          <MapPin size={18} aria-hidden="true" />
          <div><strong>{t('Location selected')}</strong><p>{position.lat.toFixed(6)}, {position.lng.toFixed(6)}</p></div>
        </div>
      )}
    </div>
  );
};

export default ComplaintLocationMap;
