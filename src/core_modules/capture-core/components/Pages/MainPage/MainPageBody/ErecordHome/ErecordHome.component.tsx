/**
 * eRecord home screen, following the DHIS2 Design System
 * (developers.dhis2.org/design-system): DHIS2 UI components, Roboto type
 * scale, 8px spacing grid, blue for the one primary action, colour never used
 * alone. Main content first, in a single focused workspace:
 *
 *   ┌ Facility name (title) · today in BS · Change facility ───────────────┐
 *   │ [sync notice, only when records wait on this device]                 │
 *   │ ┌ Find a person (primary) ─────────┐ ┌ Register ──────────────────┐ │
 *   │ ├ Today's work: Due | Recently seen ┤ │ program rows: Register/List│ │
 *   │ └───────────────────────────────────┘ └────────────────────────────┘ │
 *   └ footer ─────────────────────────────────────────────────────────────┘
 *
 * Without a facility: one card, "Where are you working today?", with
 * "Continue at …" and a searchable list.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import i18n from '@dhis2/d2-i18n';
import { useConfig } from '@dhis2/app-runtime';
import {
    Button,
    Card,
    IconAdd16,
    IconList16,
    IconLocation16,
    IconSearch24,
    Input,
    Menu,
    MenuItem,
    colors,
    spacers,
} from '@dhis2/ui';
import { withStyles, type WithStyles } from 'capture-core-utils/styles';
import { capitalizeFirstLetter } from 'capture-core-utils/string';
import { programCollection } from '../../../../../metaDataMemoryStores';
import { TrackerProgram, type Program } from '../../../../../metaData';
import { buildUrlQueryString, useNavigate } from '../../../../../utils/routing';
import { useApiDataQuery } from '../../../../../utils/reactQueryHelpers';
import { brand } from '../../../../../erecord/erecordConfig';
import { getTermLabel, LabelKeys } from '../../../../../customLabels';
import { QuickResume } from './QuickResume.component';
import { SyncStatus } from './SyncStatus.component';
import { SafeSection } from './SafeSection.component';
import { todayIso, toViewDate } from './homeDates';

const LAST_FACILITY_KEY = 'erecord:lastFacility';
const MAX_FACILITY_LOOKUP = 300; // skip the facility picker for very large hierarchies

const readLastFacility = () => {
    try {
        return localStorage.getItem(LAST_FACILITY_KEY);
    } catch {
        return null;
    }
};
const rememberFacility = (id: string) => {
    try {
        localStorage.setItem(LAST_FACILITY_KEY, id);
    } catch {
        // private mode or storage full: nothing to remember
    }
};

const cardTitle = { margin: 0, fontSize: 18, fontWeight: 500, lineHeight: '24px', color: colors.grey900 };
const helper = { margin: `${spacers.dp4} 0 0`, fontSize: 14, lineHeight: '20px', color: colors.grey700 };

const styles: Readonly<any> = {
    page: {
        background: colors.grey200,
        minHeight: 'calc(100vh - 100px)',
        display: 'flex',
        flexDirection: 'column',
    },
    inner: {
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: 1200,
        margin: '0 auto',
        padding: spacers.dp16,
        display: 'flex',
        flexDirection: 'column',
        gap: spacers.dp16,
        '@media (min-width: 768px)': { padding: `${spacers.dp24} ${spacers.dp32}`, gap: spacers.dp24 },
    },
    header: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: spacers.dp12,
    },
    title: { margin: 0, fontSize: 24, fontWeight: 500, lineHeight: '32px', color: colors.grey900 },
    subtitle: { ...helper },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: spacers.dp16,
        alignItems: 'start',
        '@media (min-width: 1024px)': {
            gridTemplateColumns: 'minmax(0, 2fr) minmax(320px, 1fr)',
            gap: spacers.dp24,
        },
    },
    column: { display: 'flex', flexDirection: 'column', gap: spacers.dp16, minWidth: 0 },
    cardBody: { padding: spacers.dp16, '@media (min-width: 768px)': { padding: spacers.dp24 } },
    cardHead: { padding: `${spacers.dp16} ${spacers.dp16} ${spacers.dp8}` },
    cardTitle,
    helper,
    findRow: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacers.dp16,
    },
    filter: { display: 'block', padding: `0 ${spacers.dp16} ${spacers.dp8}` },
    programList: { listStyle: 'none', margin: 0, padding: 0 },
    programRow: {
        display: 'flex',
        alignItems: 'center',
        gap: spacers.dp12,
        padding: `${spacers.dp12} ${spacers.dp16}`,
        borderTop: `1px solid ${colors.grey300}`,
    },
    programName: {
        flex: 1,
        minWidth: 0,
        margin: 0,
        fontSize: 14,
        fontWeight: 500,
        lineHeight: '20px',
        color: colors.grey900,
    },
    programActions: { display: 'flex', gap: spacers.dp8, flex: 'none' },
    avatar: {
        flex: 'none',
        width: 32,
        height: 32,
        borderRadius: 4,
        background: colors.grey200,
        color: colors.grey800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 14,
        fontWeight: 500,
        overflow: 'hidden',
    },
    avatarImg: { width: 24, height: 24, objectFit: 'contain' },
    srOnly: {
        position: 'absolute',
        width: 1,
        height: 1,
        padding: 0,
        margin: -1,
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        whiteSpace: 'nowrap',
        border: 0,
    },
    empty: { margin: 0, padding: spacers.dp16, fontSize: 14, color: colors.grey700 },
    chooser: { width: '100%', maxWidth: 640, margin: '0 auto' },
    continueWrap: { margin: `${spacers.dp16} 0` },
    searchWrap: { marginTop: spacers.dp16 },
    facilityMenu: {
        maxHeight: '50vh',
        overflowY: 'auto',
        border: `1px solid ${colors.grey300}`,
        borderRadius: 4,
        marginTop: spacers.dp8,
    },
    // eHMIS footer: same in every app (ehmis-gokarna/design-system/ehmis-tokens.css .ehmis-credit)
    footer: {
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: 1280,
        margin: `${spacers.dp24} auto 0`,
        padding: '14px 20px 28px',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: '6px 16px',
        borderTop: '1px solid #e3e8eb',
        fontSize: 12,
        lineHeight: 1.4,
        color: '#8a979e',
        '@media print': { display: 'none' },
    },
    footerLink: {
        color: '#5f6f78',
        fontWeight: 600,
        textDecoration: 'none',
        '&:hover': { color: brand.rose },
    },
};

type Classes = Record<string, string>;
type Props = { orgUnitId?: string };
type Facility = { id: string, displayName: string, path: string };
type Go = (path: string, params?: { [key: string]: string | undefined }) => void;

/** Program icon with a letter fallback, so a missing icon on the server never shows a broken image. */
const ProgramAvatar = ({ program, classes }: { program: Program, classes: Classes }) => {
    const { baseUrl, apiVersion } = useConfig();
    const [failed, setFailed] = useState(false);
    const iconName = program.icon?.name;
    return (
        <span className={classes.avatar} aria-hidden="true">
            {iconName && !failed ? (
                <img
                    className={classes.avatarImg}
                    src={`${baseUrl.replace(/\/$/, '')}/api/${apiVersion}/icons/${iconName}/icon`}
                    alt=""
                    onError={() => setFailed(true)}
                />
            ) : program.name.charAt(0).toUpperCase()}
        </span>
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

const useSystemTitle = () => {
    const { data } = useApiDataQuery<{ applicationTitle?: string }>(
        ['erecordHome', 'applicationTitle'],
        { resource: 'systemSettings/applicationTitle' },
        { staleTime: Infinity },
    );
    return data?.applicationTitle;
};

const useFacilityLabel = () => {
    // Respect the terms configured in DHIS2 (e.g. "Health facility").
    const { orgUnitLabel } = getTermLabel([LabelKeys.orgUnitSingular], { programId: undefined });
    return { facilityLabel: capitalizeFirstLetter(orgUnitLabel), orgUnitLabel };
};

/* ---------------------------------------------------------------- facility chooser */

type ChooserProps = {
    facilities: Array<Facility>,
    loading: boolean,
    onChoose: (id: string) => void,
    classes: Classes,
};

const FacilityList = ({ facilities, onChoose, classes }: Omit<ChooserProps, 'loading'>) => {
    const [search, setSearch] = useState('');
    const { orgUnitLabel } = useFacilityLabel();
    const visible = useMemo(() => {
        const term = search.trim().toLowerCase();
        return term ? facilities.filter(f => f.displayName.toLowerCase().includes(term)) : facilities;
    }, [facilities, search]);
    const searchLabel = i18n.t('Search {{facilityLabel}}', {
        facilityLabel: orgUnitLabel, interpolation: { escapeValue: false },
    });
    return (
        <div className={classes.searchWrap}>
            {/* eslint-disable-next-line jsx-a11y/label-has-for -- DHIS2 Input has no id prop; the label wraps it */}
            <label>
                <span className={classes.srOnly}>{searchLabel}</span>
                <Input
                    type="search"
                    value={search}
                    onChange={({ value }) => setSearch(value || '')}
                    placeholder={searchLabel}
                />
            </label>
            <div className={classes.facilityMenu}>
                <Menu>
                    {visible.map(facility => (
                        <MenuItem
                            key={facility.id}
                            label={facility.displayName}
                            icon={<IconLocation16 />}
                            onClick={() => onChoose(facility.id)}
                        />
                    ))}
                    {visible.length === 0 && (
                        <MenuItem
                            disabled
                            label={i18n.t('No match for "{{search}}"', { search, interpolation: { escapeValue: false } })}
                        />
                    )}
                </Menu>
            </div>
        </div>
    );
};

const FacilityChooser = ({ facilities, loading, onChoose, classes }: ChooserProps) => {
    const { facilityLabel, orgUnitLabel } = useFacilityLabel();
    const lastFacility = useMemo(() => {
        const id = readLastFacility();
        return id ? facilities.find(facility => facility.id === id) : undefined;
    }, [facilities]);

    if (loading || facilities.length === 1) return null;

    return (
        <div className={classes.chooser}>
            <Card dataTest="erecord-facility-chooser">
                <div className={classes.cardBody}>
                    <h1 className={classes.title}>{i18n.t('Where are you working today?')}</h1>
                    <p className={classes.helper}>
                        {facilities.length === 0
                            ? i18n.t('Choose "{{facilityLabel}}" in the bar above.', {
                                facilityLabel, interpolation: { escapeValue: false },
                            })
                            : i18n.t('Records you create are saved to this {{orgUnitLabel}}.', {
                                orgUnitLabel, interpolation: { escapeValue: false },
                            })}
                    </p>
                    {lastFacility && (
                        <div className={classes.continueWrap}>
                            <Button
                                primary
                                large
                                icon={<IconLocation16 />}
                                onClick={() => onChoose(lastFacility.id)}
                                dataTest="erecord-continue-facility"
                            >
                                {i18n.t('Continue at {{facility}}', {
                                    facility: lastFacility.displayName, interpolation: { escapeValue: false },
                                })}
                            </Button>
                        </div>
                    )}
                    {facilities.length > 0 && <FacilityList facilities={facilities} onChoose={onChoose} classes={classes} />}
                </div>
            </Card>
        </div>
    );
};

/* ---------------------------------------------------------------- register panel */

const ProgramRow = ({ program, go, classes }: { program: Program, go: Go, classes: Classes }) => {
    const isTracker = program instanceof TrackerProgram;
    const { eventLabel } = getTermLabel([LabelKeys.eventSingular], { programId: program.id });
    const createLabel = isTracker
        ? i18n.t('Register')
        : i18n.t('New {{eventLabel}}', { eventLabel, interpolation: { escapeValue: false } });
    const listLabel = i18n.t('View list for {{program}}', { program: program.name, interpolation: { escapeValue: false } });
    return (
        <li className={classes.programRow} data-test="erecord-program-card">
            <ProgramAvatar program={program} classes={classes} />
            <h3 className={classes.programName}>{program.name}</h3>
            <span className={classes.programActions}>
                <Button small secondary icon={<IconAdd16 />} onClick={() => go('/new', { programId: program.id })}>
                    {createLabel}
                </Button>
                <Button
                    small
                    icon={<IconList16 />}
                    onClick={() => go('/', { programId: program.id })}
                    aria-label={listLabel}
                    title={listLabel}
                />
            </span>
        </li>
    );
};

const RegisterPanel = ({ programs, go, classes }: { programs: Array<Program>, go: Go, classes: Classes }) => {
    const [filter, setFilter] = useState('');
    const visible = useMemo(() => {
        const term = filter.trim().toLowerCase();
        return term ? programs.filter(p => p.name.toLowerCase().includes(term)) : programs;
    }, [programs, filter]);

    const renderList = () => {
        if (programs.length === 0) {
            return (
                <p className={classes.empty}>
                    {i18n.t('No programs are available for you here. Ask your system administrator for access.')}
                </p>
            );
        }
        if (visible.length === 0) {
            return (
                <p className={classes.empty}>
                    {i18n.t('No program matches "{{filter}}"', { filter, interpolation: { escapeValue: false } })}
                </p>
            );
        }
        return (
            <ul className={classes.programList}>
                {visible.map(program => <ProgramRow key={program.id} program={program} go={go} classes={classes} />)}
            </ul>
        );
    };

    return (
        <Card dataTest="erecord-register-panel">
            <div className={classes.cardHead}>
                <h2 className={classes.cardTitle}>{i18n.t('Register')}</h2>
                <p className={classes.helper}>{i18n.t('Start a new record in the program for today\'s service.')}</p>
            </div>
            {programs.length > 6 && (
                // eslint-disable-next-line jsx-a11y/label-has-for -- DHIS2 Input has no id prop; the label wraps it
                <label className={classes.filter}>
                    <span className={classes.srOnly}>{i18n.t('Filter programs')}</span>
                    <Input
                        dense
                        type="search"
                        value={filter}
                        onChange={({ value }) => setFilter(value || '')}
                        placeholder={i18n.t('Filter programs')}
                    />
                </label>
            )}
            {renderList()}
        </Card>
    );
};

/* ---------------------------------------------------------------- workspace */

type WorkspaceProps = {
    orgUnitId: string,
    facilityName?: string,
    canChange: boolean,
    programs: Array<Program>,
    mainTrackedEntityTypeId?: string,
    go: Go,
    onChangeFacility: () => void,
    classes: Classes,
};

const Workspace = ({
    orgUnitId, facilityName, canChange, programs, mainTrackedEntityTypeId, go, onChangeFacility, classes,
}: WorkspaceProps) => {
    const { facilityLabel } = useFacilityLabel();
    return (
        <>
            <header className={classes.header}>
                <div>
                    <h1 className={classes.title}>{facilityName || facilityLabel}</h1>
                    <p className={classes.subtitle}>{i18n.t('Today')}: {toViewDate(todayIso())}</p>
                </div>
                {canChange && (
                    <Button small secondary icon={<IconLocation16 />} onClick={onChangeFacility}>
                        {i18n.t('Change {{facilityLabel}}', {
                            facilityLabel: facilityLabel.toLowerCase(), interpolation: { escapeValue: false },
                        })}
                    </Button>
                )}
            </header>

            <div className={classes.grid}>
                <div className={classes.column}>
                    <Card dataTest="erecord-find-card">
                        <div className={`${classes.cardBody} ${classes.findRow}`}>
                            <div>
                                <h2 className={classes.cardTitle}>{i18n.t('Find a person')}</h2>
                                <p className={classes.helper}>
                                    {i18n.t('Search by name, phone or ID first, so no one is registered twice.')}
                                </p>
                            </div>
                            <Button
                                primary
                                large
                                icon={<IconSearch24 />}
                                dataTest="erecord-find-person"
                                onClick={() => go('/search', { trackedEntityTypeId: mainTrackedEntityTypeId })}
                            >
                                {i18n.t('Find a person')}
                            </Button>
                        </div>
                    </Card>

                    <Card dataTest="erecord-today-card">
                        <div className={classes.cardHead}>
                            <h2 className={classes.cardTitle}>{i18n.t('Today\'s work')}</h2>
                        </div>
                        <SafeSection key={orgUnitId}><QuickResume orgUnitId={orgUnitId} /></SafeSection>
                    </Card>
                </div>

                <RegisterPanel programs={programs} go={go} classes={classes} />
            </div>
        </>
    );
};

/* ---------------------------------------------------------------- page */

const ErecordHomePlain = ({ orgUnitId, classes }: Props & WithStyles<typeof styles>) => {
    const { navigate } = useNavigate();
    const history = useHistory();
    const systemTitle = useSystemTitle();

    const allPrograms = useMemo(getAvailablePrograms, []);
    const programs = useMemo(
        () => allPrograms.filter(program => !orgUnitId || program.organisationUnits?.[orgUnitId]),
        [allPrograms, orgUnitId],
    );
    const mainTrackedEntityTypeId = useMemo(() => getMainTrackedEntityTypeId(allPrograms), [allPrograms]);
    const { facilities, loading: facilitiesLoading } = useFacilities(allPrograms);
    const currentFacility = facilities.find(facility => facility.id === orgUnitId);

    // Remember the facility, so staff who work at several get a one-tap "Continue at …".
    useEffect(() => {
        if (orgUnitId && currentFacility) rememberFacility(orgUnitId);
    }, [orgUnitId, currentFacility]);

    // A health worker with a single facility never has to choose it.
    useEffect(() => {
        if (!orgUnitId && facilities.length === 1) {
            history.replace(`/?${buildUrlQueryString({ orgUnitId: facilities[0].id })}`);
        }
    }, [orgUnitId, facilities, history]);

    const go: Go = (path, params = {}) => navigate(`${path}?${buildUrlQueryString({ ...params, orgUnitId })}`);
    const chooseFacility = (id: string) => navigate(`/?${buildUrlQueryString({ orgUnitId: id })}`);

    return (
        <div className={classes.page} data-test="erecord-home">
            <div className={classes.inner}>
                <SafeSection><SyncStatus /></SafeSection>
                {orgUnitId ? (
                    <Workspace
                        orgUnitId={orgUnitId}
                        facilityName={currentFacility?.displayName}
                        canChange={facilities.length > 1}
                        programs={programs}
                        mainTrackedEntityTypeId={mainTrackedEntityTypeId}
                        go={go}
                        onChangeFacility={() => navigate('/')}
                        classes={classes}
                    />
                ) : (
                    <FacilityChooser
                        facilities={facilities}
                        loading={facilitiesLoading}
                        onChoose={chooseFacility}
                        classes={classes}
                    />
                )}
            </div>
            <footer className={classes.footer}>
                <span>{systemTitle}</span>
                <span>
                    {i18n.t('Developed and technically supported by')}{' '}
                    <a className={classes.footerLink} href={brand.url} target="_blank" rel="noopener noreferrer">
                        {brand.company}
                    </a>
                </span>
            </footer>
        </div>
    );
};

export const ErecordHome = withStyles(styles)(ErecordHomePlain);
