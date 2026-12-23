// Shared types. Change only after agreeing in API.md.
export type Point = { x: number; y: number }; // terminal map coordinates, 0..100

export type Gate = { id: string; x: number; y: number }; // "B33"

export type Poi = {
  id: string;
  name: string;                                  // "Café Sacher"
  kind: "coffee" | "food" | "toilet" | "luggage" | "pharmacy" | "lounge" | "shop" | "security" | "passport" | "kids" | "info" | "prayer";
  x: number;
  y: number;
};

export type Flight = {
  id: string;            // "OS901"
  destination: string;
  gate: string;          // Gate.id
  boardingTime: string;  // "13:40"
  departureTime: string; // "14:00"
  status: "on_time" | "delayed" | "gate_change" | "boarding" | "closed";
};

export type Passenger = {
  id: string;            // "markus"
  name: string;          // "Markus Müller"
  flightId: string;
  language: "de" | "en";
  age: number;
  isChild: boolean;      // age < 12, gets child wording
  needs?: ("wheelchair" | "hearing" | "visual" | "unaccompanied_minor")[];
  travelClass?: "economy" | "business";
  familyId?: string;     // passengers with the same familyId belong together
  guardianId?: string;   // for children: the parent passenger id
  device: "clip" | "own_earbuds";
  deviceId?: string;     // Device.id when using an Aside clip
  x: number;
  y: number;
  demo?: boolean;        // named demo character (labelled on the map); the rest is background crowd
};

export type Device = {
  id: string;            // "clip-044-07"
  flightGroup: string;   // flight id the clip is grouped under after return
  battery: number;       // 0..100
  state: "in_use" | "returned" | "charging";
  signal: "none" | "beep" | "vibrate" | "beep_vibrate"; // set by staff "find low battery"
};

export type AnnouncementKind =
  | "airport_feed"      // routed from the airport's own announcement
  | "gate_change"
  | "leave_now"
  | "child_too_far"
  | "guardian_alert"
  | "boarding"
  | "assistant"
  | "general";

export type Announcement = {
  id: string;
  passengerId: string | "all";
  kind: AnnouncementKind;
  text: string;          // what the voice says (personalised)
  source?: string;       // original airport text, for the terminal log
  createdAt: number;
};

export type FeedSource = "aodb" | "live_mic"; // airport system event vs. gate agent speaking

export type AirportFeedItem = {
  id: string;
  source: FeedSource;
  text: string;                 // raw text the airport would have said over the PA
  matchedFlights: string[];     // router result
  matchedGates: string[];
  audience: "targeted" | "all";
  recipients: string[];         // passenger ids that got it
  createdAt: number;
};

export type AirportState = {
  airportName: string;
  gates: Gate[];
  pois: Poi[];
  flights: Flight[];
  passengers: Passenger[];
  devices: Device[];
  feed: AirportFeedItem[];
  announcements: Announcement[]; // newest last
  childMaxDistance: number;      // map units before a child alert fires
};
