/** @type {import('@dhis2/cli-app-scripts').D2Config} */
const config = {
    // Keep name 'e-record': it is the install path (/api/apps/e-record) used by the
    // earlier eRecord releases, so uploading this version upgrades them in place.
    name: 'e-record',
    title: 'eRecord',
    description:
        'eRecord is an easy health record data collection app for health workers, using the Nepali '
        + '(Bikram Sambat) calendar for every date. Developed by Aamako Maya Apps Pvt. Ltd. (Amakomaya), '
        + 'a Nepal-based digital health technology company building interoperable health platforms: '
        + 'HMIS, HL7 FHIR interoperability and DHIS2 solutions in Nepal, alongside the Amakomaya '
        + 'maternal and child health project. https://amakomaya.com',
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
