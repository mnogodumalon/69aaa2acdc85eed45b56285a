// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Strassenverzeichnis {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    strassenname?: string;
    stadtteil?: string;
    strassentyp?: LookupValue;
    notizen?: string;
  };
}

export interface Schadensmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    strasse?: string; // applookup -> URL zu 'Strassenverzeichnis' Record
    hausnummer_bereich?: string;
    gps_position?: GeoLocation; // { lat, long, info }
    schadenstyp?: LookupValue;
    schweregrad?: LookupValue;
    beschreibung?: string;
    fotos?: string;
    meldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    melder_vorname?: string;
    melder_nachname?: string;
    melder_email?: string;
    melder_telefon?: string;
  };
}

export interface Schnellmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    position?: string;
    standort?: GeoLocation; // { lat, long, info }
    art_des_schadens?: LookupValue;
    beschreibung_kurz?: string;
    foto?: string;
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    strasse_auswahl?: string; // applookup -> URL zu 'Strassenverzeichnis' Record
  };
}

export const APP_IDS = {
  STRASSENVERZEICHNIS: '69aaa2902ee766f097b49faa',
  SCHADENSMELDUNGEN: '69aaa295f6b3f2de8d78548a',
  SCHNELLMELDUNG: '69aaa296355f357c56f59886',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  straßenverzeichnis: {
    strassentyp: [{ key: "hauptstrasse", label: "Hauptstraße" }, { key: "nebenstrasse", label: "Nebenstraße" }, { key: "anliegerstrasse", label: "Anliegerstraße" }, { key: "fussgaengerzone", label: "Fußgängerzone" }, { key: "platz", label: "Platz" }],
  },
  schadensmeldungen: {
    schadenstyp: [{ key: "schlagloch", label: "Schlagloch" }, { key: "riss", label: "Riss" }, { key: "absenkung", label: "Absenkung" }, { key: "aufbruch", label: "Aufbruch" }, { key: "verschleiss_markierung", label: "Verschleiß Fahrbahnmarkierung" }, { key: "bordstein", label: "Beschädigter Bordstein" }, { key: "sonstiges", label: "Sonstiges" }],
    schweregrad: [{ key: "gering", label: "Gering" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }, { key: "kritisch", label: "Kritisch" }],
    status: [{ key: "gemeldet", label: "Gemeldet" }, { key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "behoben", label: "Behoben" }, { key: "abgelehnt", label: "Abgelehnt" }],
  },
  schnellmeldung: {
    art_des_schadens: [{ key: "schlagloch", label: "Schlagloch" }, { key: "riss", label: "Riss in der Fahrbahn" }, { key: "absenkung", label: "Absenkung" }, { key: "bordstein", label: "Beschädigter Bordstein" }, { key: "sonstiges", label: "Sonstiges" }],
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateStrassenverzeichnis = StripLookup<Strassenverzeichnis['fields']>;
export type CreateSchadensmeldungen = StripLookup<Schadensmeldungen['fields']>;
export type CreateSchnellmeldung = StripLookup<Schnellmeldung['fields']>;