import { dataElementTypes } from '../../../../../metaData';
import { convertServerToClient, convertClientToView } from '../../../../../converters';

export const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Server ISO date → the date as health workers see it everywhere else (Bikram Sambat in eRecord). */
export const toViewDate = (iso?: string): string => {
    if (!iso) return '';
    try {
        const client = convertServerToClient(iso.slice(0, 10), dataElementTypes.DATE as any);
        return String(convertClientToView(client, dataElementTypes.DATE as any) ?? iso.slice(0, 10));
    } catch {
        return iso.slice(0, 10);
    }
};
