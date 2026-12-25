import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import i18n from '@dhis2/d2-i18n';
import { useConfig } from '@dhis2/app-runtime';
import { withStyles, type WithStyles } from 'capture-core-utils/styles';
import { capitalizeFirstLetter } from 'capture-core-utils/string';
import { programCollection } from '../../../../../metaDataMemoryStores';
import { TrackerProgram, type Program } from '../../../../../metaData';
import { buildUrlQueryString, useNavigate } from '../../../../../utils/routing';
import { useApiDataQuery } from '../../../../../utils/reactQueryHelpers';
import { brand } from '../../../../../erecord/erecordConfig';
import { getTermLabel, LabelKeys } from '../../../../../customLabels';

const tap = 48; // minimum touch target for field use on phones and tablets
const MAX_FACILITY_LOOKUP = 300; // skip the facility picker for very large hierarchies

const focusRing = { outline: `3px solid ${brand.pink}`, outlineOffset: 2 };

const styles: Readonly<any> = {
    page: {
        background: brand.surface,
        minHeight: 'calc(100vh - 100px)',
        padding: 16,
        boxSizing: 'border-box',
        '@media (min-width: 768px)': { padding: '24px 32px' },
    },
    inner: { maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 },
    panel: {
        background: '#fff',
        border: `1px solid ${brand.border}`,
        borderRadius: 14,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
    },
    panelTitle: { margin: 0, fontSize: 18, fontWeight: 700, color: brand.navy },
    muted: { margin: 0, color: '#52606d', fontSize: 14 },
    facilityGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 10,
    },
    facilityButton: {
        minHeight: tap,
        padding: '8px 14px',
        textAlign: 'left',
        borderRadius: 10,
        border: `1px solid ${brand.border}`,
        background: '#fff',
        color: '#1f2933',
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer',
        '&:hover': { borderColor: brand.navy, background: '#EEF3F9' },
        '&:focus-visible': focusRing,
    },
    currentFacility: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        fontSize: 15,
        color: '#1f2933',
    },
    currentName: { fontWeight: 700, color: brand.navy },
    linkButton: {
        background: 'none',
        border: 'none',
        padding: '8px 4px',
        color: brand.rose,
        fontSize: 14,
        fontWeight: 600,
        cursor: 'pointer',
        textDecoration: 'underline',
        '&:focus-visible': focusRing,
    },
    searchButton: {
        minHeight: 56,
        width: '100%',
        padding: '0 20px',
        borderRadius: 12,
        border: 'none',
        background: brand.navy,
        color: '#fff',
        fontSize: 17,
        fontWeight: 700,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        '&:hover': { background: brand.navyDark },
        '&:focus-visible': focusRing,
    },
    sectionHead: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 12,
    },
    filter: {
        height: tap,
        minWidth: 220,
        flex: '0 1 320px',
        padding: '0 14px',
        borderRadius: 10,
        border: `1px solid ${brand.border}`,
        fontSize: 15,
        background: '#fff',
        boxSizing: 'border-box',
        '&:focus': { outline: `3px solid ${brand.pink}`, outlineOffset: 1, borderColor: brand.navy },
    },
    facilityFilter: {
        height: tap,
        width: '100%',
        maxWidth: 360,
        flex: 'none',
        padding: '0 14px',
        borderRadius: 10,
        border: `1px solid ${brand.border}`,
        fontSize: 15,
        background: '#fff',
        boxSizing: 'border-box',
        '&:focus': { outline: `3px solid ${brand.pink}`, outlineOffset: 1, borderColor: brand.navy },
    },
    list: { display: 'flex', flexDirection: 'column', gap: 10, margin: 0, padding: 0, listStyle: 'none' },
    row: {
        background: '#fff',
        border: `1px solid ${brand.border}`,
        borderRadius: 12,
        padding: '10px 12px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
    },
    rowMain: { display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 260px', minWidth: 0 },
    avatar: {
        flex: '0 0 40px',
        height: 40,
        borderRadius: 10,
        background: '#FBEAF1',
        color: brand.rose,
        fontWeight: 700,
        fontSize: 17,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    avatarImg: { width: 40, height: 40, display: 'block' },
    rowName: { margin: 0, fontSize: 16, fontWeight: 600, color: '#1f2933', lineHeight: 1.3 },
    actions: { display: 'flex', gap: 8, flex: '1 1 240px', '@media (min-width: 768px)': { flex: '0 0 auto' } },
    primary: {
        flex: 1,
        minHeight: tap,
        minWidth: 120,
        padding: '0 16px',
        border: 'none',
        borderRadius: 10,
        background: brand.rose,
        color: '#fff',
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer',
        '&:hover': { background: '#962250' },
        '&:focus-visible': focusRing,
    },
    secondary: {
        flex: 1,
        minHeight: tap,
        minWidth: 120,
        padding: '0 16px',
        borderRadius: 10,
        border: `1px solid ${brand.navy}`,
        background: '#fff',
        color: brand.navy,
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer',
        '&:hover': { background: '#EEF3F9' },
        '&:focus-visible': focusRing,
    },
    empty: {
        background: '#fff',
        border: `1px dashed ${brand.border}`,
        borderRadius: 12,
        padding: 24,
        textAlign: 'center',
        color: '#52606d',
    },
    footer: { textAlign: 'center', fontSize: 13, color: '#52606d', padding: '8px 0 16px' },
    footerLink: {
        color: brand.rose,
        fontWeight: 600,
        textDecoration: 'none',
        '&:hover': { textDecoration: 'underline' },
        '&:focus-visible': focusRing,
    },
};

type Props = { orgUnitId?: string };
type Facility = { id: string, displayName: string, path: string };

export const BrandMark = ({ size = 48, onDark = true }: { size?: number, onDark?: boolean }) => (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Amakomaya">
        <rect width="64" height="64" rx="14" fill={onDark ? 'rgba(255,255,255,0.12)' : brand.navy} />
        <g
            transform="translate(12.79 12.16) scale(0.75337) translate(-6.5 -5.83)"
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M10 55L27.6 14.4Q32 4.25 36.4 14.4L54 55" stroke="#FFFFFF" />
            <path d="M23.4 55L28.4 43.47Q32 35.16 35.6 43.47L40.6 55" stroke={brand.pink} />
        </g>
    </svg>
);

const SearchIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" strokeLinecap="round" />
    </svg>
);

/** Program icon with a letter fallback, so a missing icon on the server never shows a broken image. */
const ProgramAvatar = ({ program, classes }: { program: Program, classes: any }) => {
    const { baseUrl, apiVersion } = useConfig();
    const [failed, setFailed] = useState(false);
    const iconName = program.icon?.name;
    return (
        <div className={classes.avatar} aria-hidden="true">
            {iconName && !failed ? (
                <img
                    className={classes.avatarImg}
                    src={`${baseUrl.replace(/\/$/, '')}/api/${apiVersion}/icons/${iconName}/icon`}
                    alt=""
                    onError={() => setFailed(true)}
                />
            ) : program.name.charAt(0).toUpperCase()}
        </div>
    );
};

const getAvailablePrograms = (): Array<Program> =>
    [...programCollection.values()]
        .filter(program => program.access?.data?.read)
        .sort((a, b) => a.name.localeCompare(b.name));

/** The person type most programs use (e.g. "Health service client"), so search can skip the type choice. */
const getMainTrackedEntityTypeId = (programs: Array<Program>): string | undefined => {
    const counts = new Map<string, number>();
    programs.forEach((program) => {
        if (program instanceof TrackerProgram && program.trackedEntityType?.id) {
            const id = program.trackedEntityType.id;
            counts.set(id, (counts.get(id) || 0) + 1);
        }
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
};

/** Facilities where the user may work: units with at least one program, inside the user's own units. */
const useFacilities = (programs: Array<Program>) => {
    const programOrgUnitIds = useMemo(() => {
        const ids = new Set<string>();
        programs.forEach(program => Object.keys(program.organisationUnits || {}).forEach(id => ids.add(id)));
        return [...ids].sort();
    }, [programs]);
    const enabled = programOrgUnitIds.length > 0 && programOrgUnitIds.length <= MAX_FACILITY_LOOKUP;

    const { data: me } = useApiDataQuery<{ organisationUnits: Array<{ id: string }> }>(
        ['erecordHome', 'userOrgUnits'],
        { resource: 'me', params: { fields: 'organisationUnits[id]' } },
        { enabled },
    );
    const { data: orgUnits, isLoading } = useApiDataQuery<{ organisationUnits: Array<Facility> }>(
        ['erecordHome', 'facilities', ...programOrgUnitIds],
        {
            resource: 'organisationUnits',
            params: {
                fields: 'id,displayName,path',
                filter: `id:in:[${programOrgUnitIds.join(',')}]`,
                paging: false,
            },
        },
        { enabled },
    );

    const facilities = useMemo(() => {
        const userUnitIds = (me?.organisationUnits || []).map(unit => unit.id);
        if (!userUnitIds.length || !orgUnits?.organisationUnits) return [];
        return orgUnits.organisationUnits
            .filter(unit => userUnitIds.some(id => unit.path.split('/').includes(id)))
            .sort((a, b) => a.displayName.localeCompare(b.displayName));
    }, [me, orgUnits]);

    return { facilities, loading: enabled && isLoading };
};

const ErecordHomePlain = ({ orgUnitId, classes }: Props & WithStyles<typeof styles>) => {
    const { navigate } = useNavigate();
    const history = useHistory();
    const [filter, setFilter] = useState('');
    const [facilityFilter, setFacilityFilter] = useState('');

    const allPrograms = useMemo(getAvailablePrograms, []);
    const programs = useMemo(
        () => allPrograms.filter(program => !orgUnitId || program.organisationUnits?.[orgUnitId]),
        [allPrograms, orgUnitId],
    );
    const visiblePrograms = useMemo(() => {
        const term = filter.trim().toLowerCase();
        return term ? programs.filter(p => p.name.toLowerCase().includes(term)) : programs;
    }, [programs, filter]);
    const mainTrackedEntityTypeId = useMemo(() => getMainTrackedEntityTypeId(allPrograms), [allPrograms]);

    const { facilities, loading: facilitiesLoading } = useFacilities(allPrograms);
    const currentFacility = facilities.find(facility => facility.id === orgUnitId);
    const visibleFacilities = useMemo(() => {
        const term = facilityFilter.trim().toLowerCase();
        return term ? facilities.filter(f => f.displayName.toLowerCase().includes(term)) : facilities;
    }, [facilities, facilityFilter]);

    // A health worker with a single facility never has to choose it.
    useEffect(() => {
        if (!orgUnitId && facilities.length === 1) {
            history.replace(`/?${buildUrlQueryString({ orgUnitId: facilities[0].id })}`);
        }
    }, [orgUnitId, facilities, history]);

    // Respect the terms configured in DHIS2 (e.g. "Health facility", "Visit").
    const { orgUnitLabel } = getTermLabel([LabelKeys.orgUnitSingular], { programId: undefined });
    const facilityLabel = capitalizeFirstLetter(orgUnitLabel);

    const go = (path: string, params: { [key: string]: string | undefined } = {}) =>
        navigate(`${path}?${buildUrlQueryString({ ...params, orgUnitId })}`);

    const renderFacilityPanel = () => {
        if (orgUnitId) {
            return (
                <div className={classes.currentFacility}>
                    <span>
                        {facilityLabel}:{' '}
                        <span className={classes.currentName}>
                            {currentFacility?.displayName || i18n.t('selected in the top bar')}
                        </span>
                    </span>
                    {facilities.length > 1 && (
                        <button type="button" className={classes.linkButton} onClick={() => navigate('/')}>
                            {i18n.t('Change')}
                        </button>
                    )}
                </div>
            );
        }
        if (facilitiesLoading || facilities.length === 1) {
            return null;
        }
        return (
            <section className={classes.panel} aria-labelledby="erecord-facility">
                <h2 id="erecord-facility" className={classes.panelTitle}>
                    {i18n.t('Where are you working today?')}
                </h2>
                {facilities.length === 0 ? (
                    <p className={classes.muted}>
                        {i18n.t('Choose "{{facilityLabel}}" in the top bar.', {
                            facilityLabel, interpolation: { escapeValue: false },
                        })}
                    </p>
                ) : (
                    <>
                        {facilities.length > 8 && (
                            <input
                                type="search"
                                className={classes.facilityFilter}
                                placeholder={i18n.t('Search {{facilityLabel}}', {
                                    facilityLabel: orgUnitLabel, interpolation: { escapeValue: false },
                                })}
                                aria-label={i18n.t('Search {{facilityLabel}}', {
                                    facilityLabel: orgUnitLabel, interpolation: { escapeValue: false },
                                })}
                                value={facilityFilter}
                                onChange={event => setFacilityFilter(event.target.value)}
                            />
                        )}
                        <div className={classes.facilityGrid}>
                            {visibleFacilities.map(facility => (
                                <button
                                    key={facility.id}
                                    type="button"
                                    className={classes.facilityButton}
                                    onClick={() => navigate(`/?${buildUrlQueryString({ orgUnitId: facility.id })}`)}
                                >
                                    {facility.displayName}
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </section>
        );
    };

    return (
        <div className={classes.page} data-test="erecord-home">
            <div className={classes.inner}>
                {renderFacilityPanel()}

                <button
                    type="button"
                    className={classes.searchButton}
                    data-test="erecord-find-person"
                    onClick={() => go('/search', { trackedEntityTypeId: mainTrackedEntityTypeId })}
                >
                    <SearchIcon /> {i18n.t('Find a person')}
                </button>

                <section aria-labelledby="erecord-programs">
                    <div className={classes.sectionHead}>
                        <h2 id="erecord-programs" className={classes.panelTitle}>
                            {i18n.t('Programs')}
                        </h2>
                        {programs.length > 4 && (
                            <input
                                type="search"
                                className={classes.filter}
                                placeholder={i18n.t('Filter programs')}
                                aria-label={i18n.t('Filter programs')}
                                value={filter}
                                onChange={event => setFilter(event.target.value)}
                            />
                        )}
                    </div>
                    {visiblePrograms.length === 0 ? (
                        <div className={classes.empty}>
                            {programs.length === 0
                                ? i18n.t('No programs are available for you here. Ask your system administrator for access.')
                                : i18n.t('No program matches "{{filter}}"', {
                                    filter, interpolation: { escapeValue: false },
                                })}
                        </div>
                    ) : (
                        <ul className={classes.list}>
                            {visiblePrograms.map((program) => {
                                const isTracker = program instanceof TrackerProgram;
                                const { eventLabel, eventsLabel } = getTermLabel(
                                    [LabelKeys.eventSingular, LabelKeys.eventPlural],
                                    { programId: program.id },
                                );
                                return (
                                    <li key={program.id} className={classes.row} data-test="erecord-program-card">
                                        <div className={classes.rowMain}>
                                            <ProgramAvatar program={program} classes={classes} />
                                            <h3 className={classes.rowName}>{program.name}</h3>
                                        </div>
                                        <div className={classes.actions}>
                                            <button
                                                type="button"
                                                className={classes.primary}
                                                onClick={() => go('/new', { programId: program.id })}
                                            >
                                                {isTracker
                                                    ? i18n.t('Register new')
                                                    : i18n.t('New {{eventLabel}}', {
                                                        eventLabel, interpolation: { escapeValue: false },
                                                    })}
                                            </button>
                                            <button
                                                type="button"
                                                className={classes.secondary}
                                                onClick={() => go('/', { programId: program.id })}
                                            >
                                                {isTracker
                                                    ? i18n.t('Open list')
                                                    : i18n.t('View {{eventsLabel}}', {
                                                        eventsLabel, interpolation: { escapeValue: false },
                                                    })}
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                <footer className={classes.footer}>
                    {brand.name} · {i18n.t('by')}{' '}
                    <a className={classes.footerLink} href={brand.url} target="_blank" rel="noopener noreferrer">
                        {brand.owner}
                    </a>
                    , {brand.company}
                </footer>
            </div>
        </div>
    );
};

export const ErecordHome = withStyles(styles)(ErecordHomePlain);
