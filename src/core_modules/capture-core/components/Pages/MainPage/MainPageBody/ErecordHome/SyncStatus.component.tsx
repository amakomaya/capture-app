/**
 * eRecord sync status: DHIS2 NoticeBox, shown only when records are waiting
 * in Capture's offline outbox (redux-offline). Nothing is shown when all
 * records are synced; the header bar already says Online/Offline.
 */
import React from 'react';
import { useSelector } from 'react-redux';
import i18n from '@dhis2/d2-i18n';
import { NoticeBox } from '@dhis2/ui';

export const SyncStatus = () => {
    const { online, pending } = useSelector(({ offline }: any) => ({
        online: offline?.online !== false,
        pending: offline?.outbox?.length || 0,
    }), (a: any, b: any) => a.online === b.online && a.pending === b.pending);

    if (!pending) return null;
    if (online) {
        return (
            <NoticeBox title={i18n.t('Sending saved records')} dataTest="erecord-sync-status">
                {i18n.t('Records left to send to the server: {{count}}', { count: pending })}
            </NoticeBox>
        );
    }
    return (
        <NoticeBox warning title={i18n.t('Saved on this device')} dataTest="erecord-sync-status">
            {i18n.t(
                'Records waiting to sync: {{count}}. They will be sent automatically when you are back online. '
                + 'Keep this tab open.',
                { count: pending },
            )}
        </NoticeBox>
    );
};
