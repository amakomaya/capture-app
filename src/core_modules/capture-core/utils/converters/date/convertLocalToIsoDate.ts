import { convertToIso8601, formatCalendarDate, validateDateString } from '@dhis2/multi-calendar-dates';
import { systemSettingsStore } from 'capture-core/metaDataMemoryStores';

const inferFormat = (localDate: string): 'YYYY-MM-DD' | 'DD-MM-YYYY' =>
    (/^\d{4}-/.test(localDate) ? 'YYYY-MM-DD' : 'DD-MM-YYYY');

/**
 * Converts a date from local calendar to an ISO date string (YYYY-MM-DD)
 * @export
 * @param {string} localDate - date in local calendar format
 * @returns {string | null}
 */
export function convertLocalToIsoDate(localDate: string | null | undefined): string | null {
    if (!localDate) {
        return null;
    }

    try {
        const calendar = systemSettingsStore.get().calendar;

        // convertToIso8601 rolls impossible dates over instead of rejecting them
        // (e.g. Nepali 2083-13-01 becomes 2027-04-14), which would store a wrong date.
        const validation = validateDateString(localDate, {
            calendar: calendar as any,
            format: inferFormat(localDate),
        });
        if (validation?.validationCode === 'INVALID_DATE_IN_CALENDAR') {
            return null;
        }

        return formatCalendarDate(convertToIso8601(localDate, calendar as any));
    } catch {
        return null;
    }
}
