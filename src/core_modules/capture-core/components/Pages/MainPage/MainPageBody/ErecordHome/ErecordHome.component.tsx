import React, { useMemo, useState } from 'react';
import moment from 'moment';
import i18n from '@dhis2/d2-i18n';
import { withStyles, type WithStyles } from 'capture-core-utils/styles';
import { capitalizeFirstLetter } from 'capture-core-utils/string';
import { programCollection } from '../../../../../metaDataMemoryStores';
import { TrackerProgram, type Program } from '../../../../../metaData';
import { NonBundledDhis2Icon } from '../../../../NonBundledDhis2Icon';
import { buildUrlQueryString, useNavigate } from '../../../../../utils/routing';
import { convertIsoToLocalCalendar } from '../../../../../utils/converters/date';
import { brand } from '../../../../../erecord/erecordConfig';
import { getTermLabel, LabelKeys } from '../../../../../customLabels';

const tap = 48; // minimum touch target for field use on phones and tablets

const styles: Readonly<any> = {
    page: {
        background: brand.surface,
        minHeight: 'calc(100vh - 100px)',
        padding: '16px',
        boxSizing: 'border-box',
        '@media (min-width: 768px)': { padding: '24px 32px' },
    },
    inner: { maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 },
    hero: {
        background: `linear-gradient(135deg, ${brand.navy} 0%, ${brand.navyDark} 100%)`,
        color: '#fff',
        borderRadius: 16,
        padding: '20px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 16,
        justifyContent: 'space-between',
        '@media (min-width: 768px)': { padding: '28px 32px' },
    },
    heroBrand: { display: 'flex', alignItems: 'center', gap: 14 },
    heroTitle: { margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: '-0.01em' },
    heroSub: { margin: '2px 0 0', fontSize: 14, opacity: 0.85 },
    dateBox: {
        background: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(255,255,255,0.18)',
        borderRadius: 12,
        padding: '10px 14px',
        textAlign: 'right',
    },
    dateBs: { fontSize: 20, fontWeight: 700, fontVariantNumeric: 'tabular-nums' },
    dateAd: { fontSize: 12, opacity: 0.8 },
    steps: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 12,
        margin: 0,
        padding: 0,
        listStyle: 'none',
    },
    step: {
        background: '#fff',
        border: `1px solid ${brand.border}`,
        borderRadius: 12,
        padding: '12px 14px',
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        fontSize: 14,
        color: '#1f2933',
    },
    stepDone: { borderColor: '#9FD5B5', background: '#F1FAF4' },
    stepNum: {
        flex: '0 0 32px',
        height: 32,
        borderRadius: '50%',
        background: brand.rose,
        color: '#fff',
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepNumDone: { background: '#2E7D4F' },
    stepTitle: { fontWeight: 600, display: 'block' },
    stepHint: { color: '#52606d', fontSize: 13 },
    quickRow: { display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
    sectionHead: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    sectionTitle: { margin: 0, fontSize: 18, fontWeight: 700, color: brand.navy },
    filter: {
        height: tap,
        minWidth: 240,
        flex: '0 1 320px',
        padding: '0 14px',
        borderRadius: 10,
        border: `1px solid ${brand.border}`,
        fontSize: 15,
        background: '#fff',
        '&:focus': { outline: `3px solid ${brand.pink}`, outlineOffset: 1, borderColor: brand.navy },
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 14,
    },
    card: {
        background: '#fff',
        border: `1px solid ${brand.border}`,
        borderRadius: 14,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        transition: 'box-shadow 120ms ease, border-color 120ms ease',
        '&:hover': { boxShadow: '0 6px 18px rgba(0,43,92,0.10)', borderColor: '#B7C6DA' },
    },
    cardHead: { display: 'flex', gap: 12, alignItems: 'flex-start' },
    avatar: {
        flex: '0 0 44px',
        height: 44,
        borderRadius: 10,
        background: '#FBEAF1',
        color: brand.rose,
        fontWeight: 700,
        fontSize: 18,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    cardName: { margin: 0, fontSize: 16, fontWeight: 600, color: '#1f2933', lineHeight: 1.3 },
    badge: {
        display: 'inline-block',
        marginTop: 4,
        fontSize: 12,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 999,
        background: '#E8EEF6',
        color: brand.navy,
    },
    actions: { display: 'flex', gap: 8, marginTop: 'auto' },
    primary: {
        flex: 1,
        minHeight: tap,
        border: 'none',
        borderRadius: 10,
        background: brand.rose,
        color: '#fff',
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer',
        '&:hover': { background: '#962250' },
        '&:focus-visible': { outline: `3px solid ${brand.pink}`, outlineOffset: 2 },
    },
    secondary: {
        flex: 1,
        minHeight: tap,
        borderRadius: 10,
        border: `1px solid ${brand.navy}`,
        background: '#fff',
        color: brand.navy,
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer',
        '&:hover': { background: '#EEF3F9' },
        '&:focus-visible': { outline: `3px solid ${brand.pink}`, outlineOffset: 2 },
    },
    quickButton: {
        minHeight: tap,
        padding: '0 20px',
        borderRadius: 10,
        border: `1px solid ${brand.navy}`,
        background: brand.navy,
        color: '#fff',
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        '&:hover': { background: brand.navyDark },
        '&:focus-visible': { outline: `3px solid ${brand.pink}`, outlineOffset: 2 },
    },
    notice: { color: '#52606d', fontSize: 14 },
    empty: {
        background: '#fff',
        border: `1px dashed ${brand.border}`,
        borderRadius: 14,
        padding: 24,
        textAlign: 'center',
        color: '#52606d',
    },
    footer: { textAlign: 'center', fontSize: 12, color: '#7b8794', padding: '8px 0 16px' },
};

type Props = { orgUnitId?: string };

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
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" strokeLinecap="round" />
    </svg>
);

const getAvailablePrograms = (orgUnitId?: string): Array<Program> =>
    [...programCollection.values()]
        .filter(program => program.access?.data?.read)
        .filter(program => !orgUnitId || program.organisationUnits?.[orgUnitId])
        .sort((a, b) => a.name.localeCompare(b.name));

const ErecordHomePlain = ({ orgUnitId, classes }: Props & WithStyles<typeof styles>) => {
    const { navigate } = useNavigate();
    const [filter, setFilter] = useState('');

    const programs = useMemo(() => getAvailablePrograms(orgUnitId), [orgUnitId]);
    const visiblePrograms = useMemo(() => {
        const term = filter.trim().toLowerCase();
        return term ? programs.filter(p => p.name.toLowerCase().includes(term)) : programs;
    }, [programs, filter]);

    const todayIso = moment().format('YYYY-MM-DD');
    const todayBs = convertIsoToLocalCalendar(todayIso);
    const todayAd = moment().format('D MMM YYYY');

    // Respect the terms configured in DHIS2 (e.g. "Health facility", "Visit").
    const { orgUnitLabel } = getTermLabel([LabelKeys.orgUnitSingular], { programId: undefined });

    const go = (path: string, programId?: string) =>
        navigate(`${path}?${buildUrlQueryString({ programId, orgUnitId })}`);

    return (
        <div className={classes.page} data-test="erecord-home">
            <div className={classes.inner}>
                <header className={classes.hero}>
                    <div className={classes.heroBrand}>
                        <BrandMark size={52} />
                        <div>
                            <h1 className={classes.heroTitle}>{brand.name}</h1>
                            <p className={classes.heroSub}>
                                {i18n.t('Health record for every visit')} · स्वास्थ्य अभिलेख
                            </p>
                        </div>
                    </div>
                    <div className={classes.dateBox} aria-label={i18n.t('Today')}>
                        <div className={classes.dateBs}>{todayBs} {i18n.t('BS')}</div>
                        <div className={classes.dateAd}>{todayAd} {i18n.t('AD')}</div>
                    </div>
                </header>

                <ol className={classes.steps}>
                    <li className={`${classes.step} ${orgUnitId ? classes.stepDone : ''}`}>
                        <span className={`${classes.stepNum} ${orgUnitId ? classes.stepNumDone : ''}`}>
                            {orgUnitId ? '✓' : '1'}
                        </span>
                        <span>
                            <span className={classes.stepTitle}>{i18n.t('Choose your health facility')}</span>
                            <span className={classes.stepHint}>
                                {orgUnitId
                                    ? i18n.t('Facility selected in the top bar')
                                    : i18n.t('Use "{{orgUnitLabel}}" in the top bar', {
                                        orgUnitLabel: capitalizeFirstLetter(orgUnitLabel),
                                        interpolation: { escapeValue: false },
                                    })}
                            </span>
                        </span>
                    </li>
                    <li className={classes.step}>
                        <span className={classes.stepNum}>2</span>
                        <span>
                            <span className={classes.stepTitle}>{i18n.t('Pick a program below')}</span>
                            <span className={classes.stepHint}>{i18n.t('e.g. ANC, child immunization, OPD')}</span>
                        </span>
                    </li>
                    <li className={classes.step}>
                        <span className={classes.stepNum}>3</span>
                        <span>
                            <span className={classes.stepTitle}>{i18n.t('Register or find a person')}</span>
                            <span className={classes.stepHint}>{i18n.t('Dates are in Bikram Sambat (BS)')}</span>
                        </span>
                    </li>
                </ol>

                <div className={classes.quickRow}>
                    <button type="button" className={classes.quickButton} onClick={() => go('/search')}>
                        <SearchIcon /> {i18n.t('Find a person')}
                    </button>
                    {!orgUnitId && (
                        <span className={classes.notice}>
                            {i18n.t('Showing all your programs. Choose a facility to see only the ones used there.')}
                        </span>
                    )}
                </div>

                <section aria-labelledby="erecord-programs">
                    <div className={classes.sectionHead}>
                        <h2 id="erecord-programs" className={classes.sectionTitle}>
                            {i18n.t('Programs')} ({programs.length})
                        </h2>
                        {programs.length > 6 && (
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
                    <div style={{ height: 12 }} />
                    {visiblePrograms.length === 0 ? (
                        <div className={classes.empty}>
                            {programs.length === 0
                                ? i18n.t('No programs are available for you here. Ask your system administrator for access.')
                                : i18n.t('No program matches "{{filter}}"', {
                                    filter, interpolation: { escapeValue: false },
                                })}
                        </div>
                    ) : (
                        <div className={classes.grid}>
                            {visiblePrograms.map((program) => {
                                const isTracker = program instanceof TrackerProgram;
                                const { eventLabel, eventsLabel } = getTermLabel(
                                    [LabelKeys.eventSingular, LabelKeys.eventPlural],
                                    { programId: program.id },
                                );
                                const registerName = program instanceof TrackerProgram
                                    ? program.trackedEntityType?.name || i18n.t('Person')
                                    : capitalizeFirstLetter(eventLabel);
                                return (
                                    <article key={program.id} className={classes.card} data-test="erecord-program-card">
                                        <div className={classes.cardHead}>
                                            <div className={classes.avatar} aria-hidden="true">
                                                {program.icon ? (
                                                    <NonBundledDhis2Icon
                                                        name={program.icon.name}
                                                        color={program.icon.color}
                                                        width={44}
                                                        height={44}
                                                        cornerRadius={10}
                                                        alternativeText=""
                                                    />
                                                ) : program.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h3 className={classes.cardName}>{program.name}</h3>
                                                <span className={classes.badge}>
                                                    {i18n.t('{{registerName}} register', {
                                                        registerName, interpolation: { escapeValue: false },
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                        <div className={classes.actions}>
                                            <button
                                                type="button"
                                                className={classes.primary}
                                                onClick={() => go('/new', program.id)}
                                            >
                                                {isTracker
                                                    ? i18n.t('Register new')
                                                    : i18n.t('New {{eventLabel}}', { eventLabel })}
                                            </button>
                                            <button
                                                type="button"
                                                className={classes.secondary}
                                                onClick={() => go('/', program.id)}
                                            >
                                                {isTracker
                                                    ? i18n.t('Find / list')
                                                    : i18n.t('View {{eventsLabel}}', { eventsLabel })}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                <footer className={classes.footer}>
                    {brand.name} · {i18n.t('by')} {brand.owner}
                </footer>
            </div>
        </div>
    );
};

export const ErecordHome = withStyles(styles)(ErecordHomePlain);
