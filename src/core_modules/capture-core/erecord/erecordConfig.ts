/**
 * eRecord (amakomaya) build configuration.
 *
 * Every eRecord-specific behaviour is driven from here, so the rest of the
 * Capture code base stays as close to upstream as possible and future
 * upstream merges stay easy.
 */

export type ErecordConfig = {
    /**
     * Calendar used for every date the health worker sees or types.
     * - 'nepali': always use Bikram Sambat, regardless of the server setting
     * - 'system': follow the DHIS2 system setting (stock Capture behaviour)
     */
    calendar: 'nepali' | 'system',
    /** Locale used for month and day names in the date pickers. */
    datePickerLocale: string,
    /** Show the eRecord home screen instead of the stock "make a selection" box. */
    useHomeScreen: boolean,
};

export const erecordConfig: ErecordConfig = {
    calendar: 'nepali',
    datePickerLocale: 'ne-NP',
    useHomeScreen: true,
};

export const brand = {
    name: 'eRecord',
    owner: 'Amakomaya',
    company: 'Aamako Maya Apps Pvt. Ltd.',
    url: 'https://amakomaya.com',
    // Primary follows the shared eHMIS tokens (ehmis-gokarna/design-system/ehmis-tokens.css)
    navy: '#0B4F8A',
    navyDark: '#083A66',
    rose: '#B02A5D',
    pink: '#F06292',
    surface: '#F4F7FB',
    border: '#D5DEEA',
};

/**
 * Resolves the calendar the app should use, given the calendar configured on
 * the DHIS2 server.
 */
export const resolveCalendar = (serverCalendar?: string | null): string => {
    if (erecordConfig.calendar === 'system') {
        return serverCalendar || 'gregory';
    }
    return erecordConfig.calendar;
};

/** Locale for the date picker; falls back to the user's UI locale. */
export const getDatePickerLocale = (uiLocale?: string | null): string | undefined =>
    erecordConfig.datePickerLocale || uiLocale || undefined;
