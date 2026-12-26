/**
 * eRecord "Today's work" (Quick Resume), built with DHIS2 UI components.
 *
 *  - Due follow-ups: scheduled events at the facility due today or earlier.
 *    One tap opens the event form itself.
 *  - Recently seen: the latest people seen at the facility, one row per person
 *    (their most recent record). One tap reopens their enrollment dashboard.
 *
 * Read-only: two /api/tracker/events calls plus one batched
 * /api/tracker/trackedEntities call for names.
 */
import React, { useMemo, useState } from 'react';
import i18n from '@dhis2/d2-i18n';
import {
    CircularLoader,
    IconChevronRight16,
    IconClock16,
    Tab,
    TabBar,
    Tag,
    colors,
    spacers,
} from '@dhis2/ui';
import { withStyles, type WithStyles } from 'capture-core-utils/styles';
import { programCollection } from '../../../../../metaDataMemoryStores';
import { TrackerProgram } from '../../../../../metaData';
import { buildUrlQueryString, useNavigate } from '../../../../../utils/routing';
import { useApiDataQuery } from '../../../../../utils/reactQueryHelpers';
import { todayIso, toViewDate } from './homeDates';

const ROWS = 8;
const RECENT_FETCH = 40; // fetch more events than rows, so de-duplicating by person still fills the list

type ApiEvent = {
    event: string,
    program: string,
    programStage: string,
    orgUnit: string,
    enrollment?: string,
    trackedEntity?: string,
    scheduledAt?: string,
    occurredAt?: string,
    updatedAt?: string,
};
type EventsResponse = { events?: Array<ApiEvent>, instances?: Array<ApiEvent>, pager?: { total?: number } };
type TeAttributes = { trackedEntity: string, attributes?: Array<{ attribute: string, value: string }> };
type TrackedEntitiesResponse = { trackedEntities?: Array<TeAttributes>, instances?: Array<TeAttributes> };
type Mode = 'due' | 'recent';

const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

const styles: Readonly<any> = {
    state: {
        display: 'flex',
        alignItems: 'center',
        gap: spacers.dp12,
        padding: spacers.dp24,
        color: colors.grey700,
        fontSize: 14,
    },
    list: { listStyle: 'none', margin: 0, padding: 0 },
    row: {
        width: '100%',
        minHeight: 56,
        display: 'flex',
        alignItems: 'center',
        gap: spacers.dp12,
        padding: `${spacers.dp8} ${spacers.dp16}`,
        border: 'none',
        borderBottom: `1px solid ${colors.grey300}`,
        background: colors.white,
        textAlign: 'left',
        cursor: 'pointer',
        font: 'inherit',
        color: colors.grey900,
        '&:hover': { background: colors.grey100 },
        '&:focus-visible': { outline: `3px solid ${colors.blue600}`, outlineOffset: -3 },
    },
    main: { flex: 1, minWidth: 0 },
    name: { display: 'block', fontSize: 14, fontWeight: 500, lineHeight: '20px', ...ellipsis },
    meta: { display: 'block', fontSize: 13, color: colors.grey700, lineHeight: '18px', ...ellipsis },
    when: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: spacers.dp4,
        fontSize: 13,
        color: colors.grey700,
        whiteSpace: 'nowrap',
    },
    overdue: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: spacers.dp4,
        padding: `2px ${spacers.dp8}`,
        borderRadius: 4,
        background: colors.yellow050,
        color: colors.yellow800,
        fontWeight: 500,
    },
    chevron: { color: colors.grey500, display: 'flex' },
    more: { padding: `${spacers.dp12} ${spacers.dp16}`, fontSize: 13, color: colors.grey700 },
};

const eventsOf = (response?: EventsResponse) => response?.events || response?.instances || [];

/** Most recent record per person (or per event for event programs), keeping the server's order. */
export const onePerPerson = (events: Array<ApiEvent>, limit: number): Array<ApiEvent> => {
    const seen = new Set<string>();
    const result: Array<ApiEvent> = [];
    events.forEach((event) => {
        const key = event.trackedEntity || event.event;
        if (!seen.has(key) && result.length < limit) {
            seen.add(key);
            result.push(event);
        }
    });
    return result;
};

/** Attribute ids that make up a person's name for a tracker program (falls back to the first list columns). */
const getNameAttributeIds = (programId: string): Array<string> => {
    const program = programCollection.get(programId);
    if (!(program instanceof TrackerProgram)) return [];
    const listed = program.attributes.filter(attribute => attribute.displayInReports);
    const named = listed.filter(attribute => /name|नाम/i.test(`${attribute.name} ${attribute.formName || ''}`));
    return (named.length ? named : listed.slice(0, 2)).map(attribute => attribute.id);
};

const describe = (event: ApiEvent) => {
    const program = programCollection.get(event.program);
    const stage = program?.getStage(event.programStage);
    const stageName = stage?.name && stage.name !== program?.name ? stage.name : '';
    return [program?.name, stageName].filter(Boolean).join(' · ');
};

/** Where one tap takes the health worker: the due event's form, or the person's dashboard. */
const getTarget = (event: ApiEvent, mode: Mode): string => {
    const program = programCollection.get(event.program);
    if (!(program instanceof TrackerProgram)) {
        return `/viewEvent?viewEventId=${event.event}`;
    }
    if (mode === 'due') {
        return `/enrollmentEventEdit?${buildUrlQueryString({ orgUnitId: event.orgUnit, eventId: event.event })}`;
    }
    return `/enrollment?${buildUrlQueryString({
        programId: event.program,
        orgUnitId: event.orgUnit,
        teiId: event.trackedEntity,
        enrollmentId: event.enrollment || 'AUTO',
    })}`;
};

const FIELDS = [
    'event', 'program', 'programStage', 'orgUnit', 'enrollment',
    'trackedEntity', 'scheduledAt', 'occurredAt', 'updatedAt',
].join(',');

const useFacilityEvents = (orgUnitId: string) => {
    const today = todayIso();
    const due = useApiDataQuery<EventsResponse>(
        ['erecordHome', 'quickResume', 'due', orgUnitId, today],
        {
            resource: 'tracker/events',
            params: {
                orgUnit: orgUnitId,
                ouMode: 'DESCENDANTS',
                status: 'SCHEDULE',
                scheduledBefore: today,
                order: 'scheduledAt:desc',
                pageSize: ROWS,
                totalPages: true,
                fields: FIELDS,
            },
        },
        { staleTime: 60 * 1000, retry: false },
    );
    const recent = useApiDataQuery<EventsResponse>(
        ['erecordHome', 'quickResume', 'recent', orgUnitId],
        {
            resource: 'tracker/events',
            params: {
                orgUnit: orgUnitId, ouMode: 'DESCENDANTS', order: 'updatedAt:desc', pageSize: RECENT_FETCH, fields: FIELDS,
            },
        },
        { staleTime: 60 * 1000, retry: false },
    );
    return { due, recent };
};

const useNames = (events: Array<ApiEvent>) => {
    const ids = useMemo(
        () => [...new Set(events.map(event => event.trackedEntity).filter(Boolean) as Array<string>)].sort(),
        [events],
    );
    const { data } = useApiDataQuery<TrackedEntitiesResponse>(
        ['erecordHome', 'quickResume', 'names', ...ids],
        ids.length ? {
            resource: 'tracker/trackedEntities',
            params: {
                trackedEntities: ids.join(','),
                ouMode: 'ACCESSIBLE',
                fields: 'trackedEntity,attributes[attribute,value]',
                pageSize: ids.length,
            },
        } : undefined,
        { enabled: ids.length > 0, staleTime: 5 * 60 * 1000, retry: false },
    );
    return useMemo(() => {
        const byId = new Map<string, Map<string, string>>();
        (data?.trackedEntities || data?.instances || []).forEach((te) => {
            byId.set(te.trackedEntity, new Map((te.attributes || []).map(a => [a.attribute, a.value])));
        });
        return (event: ApiEvent): string => {
            const values = event.trackedEntity ? byId.get(event.trackedEntity) : undefined;
            if (!values) return '';
            return getNameAttributeIds(event.program).map(id => values.get(id)).filter(Boolean).join(' ');
        };
    }, [data]);
};

const useQuickResumeData = (orgUnitId: string) => {
    const { due, recent } = useFacilityEvents(orgUnitId);
    const dueEvents = eventsOf(due.data);
    const recentData = recent.data;
    const recentEvents = useMemo(() => onePerPerson(eventsOf(recentData), ROWS), [recentData]);
    const allEvents = useMemo(() => [...dueEvents, ...recentEvents], [dueEvents, recentEvents]);
    const nameOf = useNames(allEvents);
    return {
        dueEvents,
        recentEvents,
        dueTotal: due.data?.pager?.total ?? dueEvents.length,
        nameOf,
        failed: Boolean(due.error && recent.error),
        loading: due.isLoading || recent.isLoading,
    };
};

type RowProps = {
    event: ApiEvent,
    mode: Mode,
    name: string,
    today: string,
    onOpen: (path: string) => void,
    classes: any,
};

const ResumeRow = ({ event, mode, name, today, onOpen, classes }: RowProps) => {
    const date = mode === 'due' ? event.scheduledAt : (event.occurredAt || event.updatedAt);
    const overdue = mode === 'due' && !!event.scheduledAt && event.scheduledAt.slice(0, 10) < today;
    const dueToday = mode === 'due' && !overdue;
    return (
        <li>
            <button type="button" className={classes.row} onClick={() => onOpen(getTarget(event, mode))}>
                <span className={classes.main}>
                    <span className={classes.name}>{name || describe(event)}</span>
                    <span className={classes.meta}>{describe(event)}</span>
                </span>
                <span className={classes.when}>
                    {overdue && <span className={classes.overdue}><IconClock16 /> {i18n.t('Overdue')}</span>}
                    {dueToday && <Tag neutral>{i18n.t('Due today')}</Tag>}
                    {toViewDate(date)}
                </span>
                <span className={classes.chevron} aria-hidden><IconChevronRight16 /></span>
            </button>
        </li>
    );
};

const getEmptyText = (mode: Mode) => (mode === 'due'
    ? i18n.t('No follow-ups are due today.')
    : i18n.t('No records here yet. Use "Find a person" or register someone new.'));

type Props = { orgUnitId: string };

const QuickResumePlain = ({ orgUnitId, classes }: Props & WithStyles<typeof styles>) => {
    const { navigate } = useNavigate();
    const { dueEvents, recentEvents, dueTotal, nameOf, failed, loading } = useQuickResumeData(orgUnitId);
    const [chosenTab, setTab] = useState<Mode | null>(null);
    const mode: Mode = chosenTab || (dueEvents.length || loading ? 'due' : 'recent');
    const rows = mode === 'due' ? dueEvents : recentEvents;
    const today = todayIso();

    const renderBody = () => {
        if (loading) {
            return (
                <div className={classes.state}>
                    <CircularLoader small /> {i18n.t('Loading today\'s work…')}
                </div>
            );
        }
        if (failed) {
            return (
                <div className={classes.state}>
                    {i18n.t('Today\'s work could not be loaded. Check the connection, then refresh the page.')}
                </div>
            );
        }
        if (!rows.length) return <div className={classes.state}>{getEmptyText(mode)}</div>;
        return (
            <ul className={classes.list} role="tabpanel">
                {rows.map(event => (
                    <ResumeRow
                        key={event.event}
                        event={event}
                        mode={mode}
                        name={nameOf(event)}
                        today={today}
                        onOpen={navigate}
                        classes={classes}
                    />
                ))}
            </ul>
        );
    };

    return (
        <div data-test="erecord-quick-resume">
            <TabBar fixed>
                <Tab selected={mode === 'due'} onClick={() => setTab('due')}>
                    {i18n.t('Due follow-ups')}
                    {dueTotal > 0 ? ` (${dueTotal})` : ''}
                </Tab>
                <Tab selected={mode === 'recent'} onClick={() => setTab('recent')}>
                    {i18n.t('Recently seen')}
                </Tab>
            </TabBar>
            {renderBody()}
            {mode === 'due' && !loading && dueTotal > dueEvents.length && (
                <div className={classes.more}>
                    {i18n.t('Showing the {{shown}} most recent of {{total}}. Open a program list to see all.', {
                        shown: dueEvents.length, total: dueTotal,
                    })}
                </div>
            )}
        </div>
    );
};

export const QuickResume = withStyles(styles)(QuickResumePlain);
