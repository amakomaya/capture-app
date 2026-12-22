/** @type {import('@dhis2/cli-app-scripts').D2Config} */
const config = {
    // Keep name 'e-record': it is the install path (/api/apps/e-record) used by the
    // earlier eRecord releases, so uploading this version upgrades them in place.
    name: 'e-record',
    title: 'eRecord',
    description:
        'eRecord by Amakomaya: easy health record data collection for health workers (Nepali calendar).',
    type: 'app',
    direction: 'auto',
    // No App Hub id: this is a custom app and must not claim the core Capture app's id.
    minDHIS2Version: '2.41',
    coreApp: false,

    entryPoints: {
        app: './src/index.tsx',
    },
    shortcuts: [
        {
            name: 'Find a person',
            url: '#/search',
        },
    ],

    viteConfigExtensions: './vite.config.mts',
};

module.exports = config;
