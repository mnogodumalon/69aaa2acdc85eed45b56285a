import type { Schadensmeldungen, Schnellmeldung } from './app';

export type EnrichedSchadensmeldungen = Schadensmeldungen & {
  strasseName: string;
};

export type EnrichedSchnellmeldung = Schnellmeldung & {
  strasse_auswahlName: string;
};
