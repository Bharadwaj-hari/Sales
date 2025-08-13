import { MapContainer, TileLayer } from "react-leaflet";
import Route from "./MapRoute"; // Import the Route component
import 'leaflet/dist/leaflet.css';
import { API_MAP_URL } from "../../../config/url.config";
// Define source and destination coordinates
const source: [number, number] =[22.7861, 88.6144]; // Chennai
const destination: [number, number] =[13.0827, 80.2707]  // Falta


export default function LeafMap() {
  return (
    <MapContainer
      center={source} // Center the map on the source location
      zoom={5} // Set a default zoom level
      style={{ height: "200px", width: "100%" }} // Adjust the map size
    >
      {/* Tile layer for map rendering */}
      <TileLayer
        url={API_MAP_URL}
        attribution="&copy; "
      />
      {/* Draw the route on the map */}
      <Route source={source} destination={destination} />
    </MapContainer>
  );
}
