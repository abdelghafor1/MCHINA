export type CityId =
  | "casablanca"
  | "rabat"
  | "marrakech"
  | "fes"
  | "tangier"
  | "agadir"
  | "meknes"
  | "oujda"
  | "tetouan"
  | "kenitra"
  | "el_jadida"
  | "beni_mellal";

export type City = {
  id: CityId;
  coordinates: {
    lat: number;
    lng: number;
  };
};

export const MOROCCAN_CITIES: City[] = [
  { id: "casablanca", coordinates: { lat: 33.5731, lng: -7.5898 } },
  { id: "rabat", coordinates: { lat: 34.0209, lng: -6.8416 } },
  { id: "marrakech", coordinates: { lat: 31.6295, lng: -7.9811 } },
  { id: "fes", coordinates: { lat: 34.0181, lng: -5.0078 } },
  { id: "tangier", coordinates: { lat: 35.7595, lng: -5.834 } },
  { id: "agadir", coordinates: { lat: 30.4278, lng: -9.5981 } },
  { id: "meknes", coordinates: { lat: 33.8935, lng: -5.5473 } },
  { id: "oujda", coordinates: { lat: 34.6814, lng: -1.9086 } },
  { id: "tetouan", coordinates: { lat: 35.5785, lng: -5.3684 } },
  { id: "kenitra", coordinates: { lat: 34.261, lng: -6.5802 } },
  { id: "el_jadida", coordinates: { lat: 33.2316, lng: -8.5007 } },
  { id: "beni_mellal", coordinates: { lat: 32.3373, lng: -6.3498 } },
];

export const getCityById = (id: CityId) => MOROCCAN_CITIES.find((city) => city.id === id);
