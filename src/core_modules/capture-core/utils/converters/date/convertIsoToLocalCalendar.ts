import moment from 'moment';
import {
    convertFromIso8601,
    formatCalendarDate,
} from '@dhis2/multi-calendar-dates';
import { systemSettingsStore } from 'capture-core/metaDataMemoryStores';
import { formatMomentEn } from 'capture-core-utils/date';

/**
 * Converts a date from ISO calendar to local calendar
 * @export
 * @param {string} isoDate - date in ISO format
 * @returns {string}
 */

export function convertIsoToLocalCalendar(isoDate: string | null | undefined): string {
    if (!isoDate) {
        return '';
    }

    const momentDate = moment(isoDate);
    if (!momentDate.isValid()) {
        return '';
    }

    const formattedIsoDate = formatMomentEn(momentDate, 'YYYY-MM-DD');

    const calendar = systemSettingsStore.get().calendar;
    const dateFormat = systemSettingsStore.get().dateFormat;

    try {
        const localDate = convertFromIso8601(formattedIsoDate, calendar as any);
        return formatCalendarDate(localDate, { format: dateFormat });
    } catch (error) {
        // Some calendars only cover a limited range (Nepali: 1970-2100 BS, roughly
        // 1913-2043 AD). A single out-of-range value, such as a very old date of birth,
        // must not crash a list or a form. Show the Gregorian date instead: date inputs
        // then flag it as invalid, so it is corrected and never silently cleared.
        // eslint-disable-next-line no-console
        console.warn(`Date ${formattedIsoDate} cannot be shown in the ${calendar} calendar`, error);
        return formatMomentEn(momentDate, dateFormat === 'DD-MM-YYYY' ? 'DD-MM-YYYY' : 'YYYY-MM-DD');
    }
}
