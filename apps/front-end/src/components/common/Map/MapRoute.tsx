import React, { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import { API_ROUTE_URL } from "../../../config/url.config";

// Define types for source and destination
interface RouteProps {
  source: [number, number]; // [latitude, longitude]
  destination: [number, number]; // [latitude, longitude]
}

const Route: React.FC<RouteProps> = ({ source, destination }) => {
  const map = useMap();

  useEffect(() => {
    const fetchRoute = async () => {
      try {
        // Fetch route data from the OSRM API
        const response = await fetch(
          `${API_ROUTE_URL}${source[1]},${source[0]};${destination[1]},${destination[0]}?overview=full&geometries=geojson`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch route data");
        }

        const data = await response.json();

        // Decode the route geometry
        const coordinates = data.routes[0]?.geometry.coordinates.map(
          (coord: [number, number]) => [coord[1], coord[0]] // Switch to [lat, lng]
        );

        if (coordinates) {
          // Add the polyline to the map
          L.polyline(coordinates, { color: "red" }).addTo(map);

          // Adjust the map view to fit the route
          map.fitBounds(L.polyline(coordinates).getBounds());
        }
      } catch (error) {
        console.error("Error fetching or rendering route:", error);
      }
    };

    fetchRoute();
  }, [source, destination, map]);

  return null;
};

export default Route;
