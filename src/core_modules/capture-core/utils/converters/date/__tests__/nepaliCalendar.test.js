import moment from 'moment';
import { systemSettingsStore } from 'capture-core/metaDataMemoryStores';
import { getCalculatedValues, calculatedValuesFromNumbersBlur } from 'capture-ui/AgeField/AgeField.component';
import { convertIsoToLocalCalendar } from '../convertIsoToLocalCalendar';
import { convertLocalToIsoDate } from '../convertLocalToIsoDate';
import { convertLocalToIsoCalendar } from '../convertLocalToIsoCalendar';
import { resolveCalendar } from '../../../../erecord/erecordConfig';

// eRecord regression tests for the Nepali (Bikram Sambat) calendar.
describe('eRecord Nepali calendar', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        systemSettingsStore.set({ calendar: 'nepali', dateFormat: 'YYYY-MM-DD' });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('forces the Nepali calendar whatever the server calendar is', () => {
        expect(resolveCalendar('gregory')).toBe('nepali');
        expect(resolveCalendar('iso8601')).toBe('nepali');
        expect(resolveCalendar(undefined)).toBe('nepali');
    });

    it('converts ISO dates to Bikram Sambat and back', () => {
        expect(convertIsoToLocalCalendar('2026-12-22')).toBe('2083-09-07');
        expect(convertLocalToIsoDate('2083-09-07')).toBe('2026-12-22');
        expect(moment(convertLocalToIsoCalendar('2083-09-07')).format('YYYY-MM-DD')).toBe('2026-12-22');
    });

    it('supports the DD-MM-YYYY system date format', () => {
        systemSettingsStore.set({ calendar: 'nepali', dateFormat: 'DD-MM-YYYY' });
        expect(convertIsoToLocalCalendar('2026-12-22')).toBe('07-09-2083');
        expect(convertLocalToIsoDate('07-09-2083')).toBe('2026-12-22');
    });

    it('does not crash on dates outside the Nepali calendar range', () => {
        expect(() => convertIsoToLocalCalendar('1905-03-01')).not.toThrow();
        expect(convertIsoToLocalCalendar('1905-03-01')).toBe('1905-03-01');
        expect(convertIsoToLocalCalendar('2050-01-01')).toBe('2050-01-01');
    });

    it('rejects impossible Bikram Sambat dates instead of rolling them over', () => {
        expect(convertLocalToIsoDate('2083-13-01')).toBeNull();
        expect(convertLocalToIsoDate('2083-09-31')).toBeNull();
        expect(convertLocalToIsoDate('1969-12-30')).toBeNull();
        expect(convertLocalToIsoCalendar('2083-13-01')).toBe('');
    });

    it('does not crash the age field for out-of-range dates or ages', () => {
        expect(() => getCalculatedValues('1950-01-01', 'nepali', 'YYYY-MM-DD')).not.toThrow();
        expect(getCalculatedValues('1950-01-01', 'nepali', 'YYYY-MM-DD').years).toBe('');

        const tooOld = calculatedValuesFromNumbersBlur({ years: '130', months: '', days: '' }, 'nepali', 'YYYY-MM-DD');
        expect(tooOld.date).toBe('');
        expect(tooOld.years).toBe('130');
    });

    it('calculates age from a Bikram Sambat date', () => {
        const { date, years } = calculatedValuesFromNumbersBlur(
            { years: '25', months: '0', days: '0' }, 'nepali', 'YYYY-MM-DD',
        );
        expect(date).toMatch(/^20\d{2}-\d{2}-\d{2}$/);
        expect(years).toBe('25');
    });
});
