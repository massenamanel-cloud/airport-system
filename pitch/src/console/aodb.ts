import type { CFlight, FlightEvent, World } from './world';

/**
 * A simulated airport operational database (AODB) for the fictional Nova International (NVA).
 *
 * Real airports keep every flight leg in an AODB and publish changes to
 * subscribers as IATA AIDX "FlightLegNotifRQ" messages. Aside never owns
 * this data: it subscribes to the feed, the way a gate display does.
 *
 * Here the database and its message stream are made up but shaped like the
 * real thing: leg records with schedule, estimate, gate, stand, aircraft and
 * booked load, and a scripted day of change events, each turned into an
 * AIDX-style XML message that then drives the announcements.
 */

export const AIRPORT = 'NVA';
export const OP_DATE = '2026-12-12';
/** the airport is UTC+1 in December; AIDX timestamps are UTC */
const UTC_OFFSET = 60;

/** static leg data the console's flight list does not carry */
type LegRef = { airline: string; number: string; dest: string; type: string; reg: string; stand: string; booked: number; seats: number };
export const LEG_REF: Record<string, LegRef> = {
  OS455: { airline: 'OS', number: '455', dest: 'LHR', type: 'A320', reg: 'OE-LBO', stand: '12', booked: 142, seats: 174 },
  AZ133: { airline: 'AZ', number: '133', dest: 'FCO', type: 'A319', reg: 'EI-IMB', stand: '21', booked: 118, seats: 144 },
  LH908: { airline: 'LH', number: '908', dest: 'MUC', type: 'CRJ9', reg: 'D-ACNA', stand: '04', booked: 71, seats: 90 },
  AF1238: { airline: 'AF', number: '1238', dest: 'CDG', type: 'A318', reg: 'F-GUGA', stand: '31', booked: 109, seats: 131 },
  NH206: { airline: 'NH', number: '206', dest: 'HND', type: 'B789', reg: 'JA882A', stand: '35', booked: 214, seats: 246 },
  IB3121: { airline: 'IB', number: '3121', dest: 'MAD', type: 'A20N', reg: 'EC-NAZ', stand: '15', booked: 156, seats: 186 },
};

/** boarding opens 30 minutes before scheduled off-block */
export const BOARD_LEAD = 30;
export const std = (f: CFlight) => f.boarding + BOARD_LEAD;
export const etd = (f: CFlight) => std(f) + f.delay;

/** AIDX-style operational status codes */
export const STATUS_CODE: Record<CFlight['status'], string> = {
  'On time': 'SCH',
  Delayed: 'DLY',
  Boarding: 'BRD',
  'Final call': 'FNL',
};

/** the day's change events, in the order the AODB publishes them */
export const SCRIPT: [string, FlightEvent][] = [
  ['LH908', 'delay'],
  ['OS455', 'boarding'],
  ['AZ133', 'gate_change'],
  ['OS455', 'final_call'],
  ['AF1238', 'delay'],
  ['NH206', 'gate_change'],
  ['LH908', 'boarding'],
  ['IB3121', 'delay'],
  ['AZ133', 'boarding'],
  ['LH908', 'final_call'],
  ['AF1238', 'delay'],
  ['NH206', 'delay'],
  ['AZ133', 'final_call'],
  ['IB3121', 'gate_change'],
  ['AF1238', 'boarding'],
  ['NH206', 'boarding'],
  ['AF1238', 'final_call'],
  ['IB3121', 'boarding'],
  ['NH206', 'final_call'],
  ['IB3121', 'final_call'],
];

/** next scripted event that is still valid for the current state, or null at end of day */
export function nextScripted(w: World, from: number): { at: number; flight: string; event: FlightEvent } | null {
  for (let i = from; i < SCRIPT.length; i++) {
    const [id, event] = SCRIPT[i];
    const f = w.flights.find((x) => x.id === id);
    if (!f || f.status === 'Final call') continue;
    if (event === 'final_call' && f.status !== 'Boarding') continue;
    if ((event === 'delay' || event === 'gate_change') && f.status === 'Boarding') continue;
    return { at: i, flight: id, event };
  }
  return null;
}

export type Change = { field: string; from: string; to: string };
export type AodbMsg = {
  seq: number;
  /** local time hh:mm:ss */
  time: string;
  txn: string;
  flight: string;
  code: string;
  event: FlightEvent;
  changes: Change[];
  xml: string;
  /** id of the announcement this message produced */
  itemId?: number;
};

const hm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
const iso = (localMin: number) => `${OP_DATE}T${hm(localMin - UTC_OFFSET)}:00Z`;

/** diff the leg before and after an event: the fields an AODB update carries */
function diff(a: CFlight, b: CFlight): Change[] {
  const out: Change[] = [];
  if (a.status !== b.status) out.push({ field: 'OperationalStatus', from: STATUS_CODE[a.status], to: STATUS_CODE[b.status] });
  if (a.gate !== b.gate) out.push({ field: 'Gate', from: a.gate, to: b.gate });
  if (a.delay !== b.delay) out.push({ field: 'OFB EST', from: hm(etd(a)), to: hm(etd(b)) });
  return out;
}

export function aodbMessage(seq: number, opsMin: number, time: string, before: World, after: World, flightId: string, event: FlightEvent): AodbMsg {
  const a = before.flights.find((f) => f.id === flightId)!;
  const b = after.flights.find((f) => f.id === flightId)!;
  const r = LEG_REF[flightId];
  const txn = `${AIRPORT}-${OP_DATE.replace(/-/g, '')}-${String(seq).padStart(5, '0')}`;
  const stamp = `${OP_DATE}T${hm(opsMin - UTC_OFFSET)}:${time.slice(6, 8) || '00'}Z`;
  const boardingTime = b.status === 'Boarding' || b.status === 'Final call' ? `\n      <OperationTime OperationQualifier="BRD" TimeType="ACT">${stamp}</OperationTime>` : '';
  const xml = `<IATA_AIDX_FlightLegNotifRQ TimeStamp="${stamp}" Version="21.3" TransactionIdentifier="${txn}">
  <Originator CompanyShortName="${AIRPORT}" TravelSector="Airport"/>
  <FlightLeg>
    <LegIdentifier>
      <Airline CodeContext="IATA">${r.airline}</Airline>
      <FlightNumber>${r.number}</FlightNumber>
      <DepartureAirport CodeContext="IATA">${AIRPORT}</DepartureAirport>
      <ArrivalAirport CodeContext="IATA">${r.dest}</ArrivalAirport>
      <OriginDate>${OP_DATE}</OriginDate>
    </LegIdentifier>
    <LegData>
      <OperationalStatus>${STATUS_CODE[b.status]}</OperationalStatus>
      <ServiceType>J</ServiceType>
      <AirportResources Usage="Actual">
        <Resource DepartureOrArrival="Departure">
          <AircraftParkingPosition>${r.stand}</AircraftParkingPosition>
          <Gate>${b.gate}</Gate>
        </Resource>
      </AirportResources>
      <OperationTime OperationQualifier="OFB" TimeType="SCT">${iso(std(b))}</OperationTime>
      <OperationTime OperationQualifier="OFB" TimeType="EST">${iso(etd(b))}</OperationTime>${boardingTime}
      <AircraftInfo>
        <AircraftType>${r.type}</AircraftType>
        <Registration>${r.reg}</Registration>
      </AircraftInfo>
      <PaxCount Qualifier="Booked">${r.booked}</PaxCount>
    </LegData>
  </FlightLeg>
</IATA_AIDX_FlightLegNotifRQ>`;
  return { seq, time, txn, flight: flightId, code: b.code, event, changes: diff(a, b), xml };
}
