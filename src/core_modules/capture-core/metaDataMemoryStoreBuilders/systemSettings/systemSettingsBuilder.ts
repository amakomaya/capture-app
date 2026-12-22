import { SystemSettings } from '../../metaData';
import { systemSettingsStore } from '../../metaDataMemoryStores';
import { getMainStorageController, MAIN_STORES } from '../../storageControllers';
import { resolveCalendar } from '../../erecord/erecordConfig';

async function getSystemSettingsFromStore() {
    const storageController = getMainStorageController();
    return storageController.getAll(MAIN_STORES.SYSTEM_SETTINGS);
}

export async function buildSystemSettingsAsync(cacheData?: any[] | null) {
    const loadedCacheData = cacheData || await getSystemSettingsFromStore();

    const systemSettings = new SystemSettings();
    loadedCacheData.forEach((setting) => {
        systemSettings[setting.id] = setting.value;
    });

    // eRecord: one place decides the calendar for the whole app (pickers,
    // converters, validation, lists), so dates can never mix calendars.
    systemSettings.calendar = resolveCalendar(systemSettings.calendar);
    systemSettings.trackerAppRelativePath = 'dhis-web-tracker-capture';

    systemSettingsStore.set(systemSettings);
}
