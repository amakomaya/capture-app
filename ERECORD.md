# eRecord by Amakomaya

eRecord is a version of the DHIS2 Capture app, adapted so health workers can
collect individual health records quickly, **with every date in the Nepali
(Bikram Sambat) calendar**.

- Live app: <https://ehmis.gokarneshwormun.gov.np/apps/e-record#/>
- DHIS2 server: 2.42.x (eRecord supports 2.41 and later)
- Based on: DHIS2 Capture 107.10.5

![eRecord home](docs/erecord/home-desktop.png)

---

## What's new in 0.0.13 (eHMIS Express Entry, phase 1)

- **Quick Resume** on the home screen once a facility is chosen:
  - *Due follow-ups*: scheduled visits due today or earlier (overdue in red, BS dates). One tap
    opens that visit's form directly.
  - *Recently updated*: the latest records at the facility; one tap reopens the person.
- **Sync status**: a banner shows how many records are saved on this device and waiting to sync
  (only when there are any).
- **Continue at …**: staff who work at several facilities get a one-tap button for the last one used.
- Footer matches the other eHMIS apps. Primary colour follows the shared eHMIS tokens.
- Design and roadmap: `../docs/ERECORD-EXPRESS-ENTRY.md`.

## What's new in 0.0.10

- Simpler home screen: pick your health facility once from a list of buttons
  (chosen automatically when you work at only one), then one big
  **Find a person** button and a short list of programs.
- **Find a person** opens the search form directly, with no "choose a type" step.
- A program whose icon is missing on the server shows its first letter instead
  of a broken image.

## What's new in 0.0.9

- Home screen simplified: removed the banner (title and BS/AD date), the
  "Showing all your programs" note and the BS hint.
- Footer now reads "eRecord · by Amakomaya, Aamako Maya Apps Pvt. Ltd." with a
  link to <https://amakomaya.com>.

## What's new in 0.0.8

**Nepali calendar fixes**

| Problem in 0.0.7 | Fix in 0.0.8 |
| --- | --- |
| `'nepali'` was hardcoded in about 25 files, so any screen that was missed used a different calendar | The calendar is set once, when system settings load (`src/core_modules/capture-core/erecord/erecordConfig.ts`), so every picker, list, converter and validation uses the same one |
| A date outside the Nepali calendar range (before 1970 BS or after 2100 BS, roughly before 1913 AD or after 2043 AD), such as a very old date of birth, made lists and forms crash | The date is shown in AD instead and the date input marks it invalid, so it gets corrected rather than silently cleared |
| An impossible BS date (for example `2083-13-01` or `2083-09-31`) was saved as a different real date | These dates are now rejected |
| Typing an age over about 113 years crashed the age field | The age field now asks for a correction instead of crashing |
| The home page called a React hook after an early return, which could crash it when the page changed | The home page was rebuilt (see below) |
| The search page fell back to a hardcoded tracked entity type (`CWkDesHkKCs`) | The hack is removed; the normal search page is used |

**Redesign and branding**

- New eRecord home screen in amakomaya colours. It shows three steps (choose facility → choose program → register or find),
  a large **Find a person** button, and a card for each program with
  **Register new** and **Find / list** buttons. The cards are big enough to tap
  on phones and tablets.
- The home screen only lists programs the user can open. Once a facility is
  chosen, it only lists programs assigned to that facility.
- New eRecord app icon and favicons based on the amakomaya "Two Peaks" mark
  (`public/brand/erecord-icon.svg`).
- eRecord keeps its offline cache in its own IndexedDB database
  (`dhis2ca-erecord-…`), so it no longer clashes with the built-in Capture app
  on the same server.
- Upgraded from Capture 104.1.1 to 107.10.5, which brings three major versions
  of upstream fixes.

---

## Install or upgrade on the DHIS2 server

You need a DHIS2 user with the **App Management** authority.

1. Download `e-record-0.0.10.zip` from the GitHub release (or build it, see below).
2. Open **App Management** at
   <https://ehmis.gokarneshwormun.gov.np/dhis-web-app-management/>
   and choose **Manual install** → **Upload app**. Select the zip file.
3. The app key is still `e-record`, so this **upgrades the existing eRecord
   in place**. The URL stays `/apps/e-record`.
4. Open the app once yourself and check:
   - the home screen lists your programs,
   - a date field opens a Nepali calendar,
   - registering a person and adding an event both work.

### Give health workers access

1. Go to **Users → User role** and open the health worker role.
2. Under **Apps**, tick **erecord app** (authority `M_erecord`).
3. Check that the role or user has data capture access to the programs, and
   that users are assigned to their health facility (organisation unit).

### First launch after the upgrade

eRecord now uses its own offline cache, so the first time each user opens
0.0.8 it downloads program metadata again. This happens once and takes a few
seconds on a normal connection. Tell users to wait for the loading screen to
finish.

---

## Health worker quick guide (छोटो निर्देशन)

1. **Choose your health facility** on the home screen ("Where are you working
   today?"). If you work at only one, it is chosen for you.
   (आफ्नो स्वास्थ्य संस्था छान्नुहोस्)
2. **Find a person** to search for someone already registered, or choose a
   program, for example ANC, immunization or OPD.
   (व्यक्ति खोज्नुहोस् वा कार्यक्रम छान्नुहोस्)
3. **Register new** to add a person. **Open list** shows everyone in that
   program at your facility.
   (नयाँ दर्ता वा खोज्नुहोस्)
4. **All dates are in Bikram Sambat (BS).** Type them as `YYYY-MM-DD`, for
   example `2083-09-07`, or pick them from the calendar.

If an old date shows in AD (for example `1910-05-01`) and the field is red, it
is outside the Nepali calendar range. Enter the correct BS date.

---

## Configuration

All eRecord-specific settings are in
`src/core_modules/capture-core/erecord/erecordConfig.ts`:

| Setting | Default | Meaning |
| --- | --- | --- |
| `calendar` | `'nepali'` | `'nepali'` always uses BS. `'system'` follows the DHIS2 server's calendar setting |
| `datePickerLocale` | `'ne-NP'` | Language of the month and day names in date pickers |
| `useHomeScreen` | `true` | `false` shows the stock Capture start page instead |
| `brand` | amakomaya colours | Colours used by the home screen |

Keeping these settings in one file keeps the rest of the code close to
upstream Capture, which makes future upgrades easier.

---

## Build from source

Requirements: Node.js 20 or later and Yarn 1.22.

```sh
git clone https://github.com/amakomaya/capture-app.git
cd capture-app
git checkout erecord-app-v8
yarn install --frozen-lockfile
yarn build                     # creates build/bundle/e-record-<version>.zip
```

Run it locally against a DHIS2 server:

```sh
yarn start                     # opens http://localhost:3000
# sign in with the server URL (for example https://ehmis.gokarneshwormun.gov.np)
# and a test user. The server must allow http://localhost:3000 under
# System Settings → Access → CORS allowlist.
```

Checks:

```sh
npx d2-app-scripts test        # unit tests (includes the Nepali calendar tests)
./node_modules/.bin/tsc --noEmit
yarn linter:check
```

### Releasing a new version

**Automatic (recommended).** Bump `version` in `package.json`, commit and push.
Then tag and push the tag:

```sh
git tag erecord-v0.0.10
git push origin erecord-v0.0.10
```

The `eRecord: release` workflow (`.github/workflows/erecord-release.yml`)
checks that the tag matches `package.json`, runs the tests, builds the app and
publishes a GitHub release with `e-record-<version>.zip`. Installing it on the
DHIS2 server is still done by hand in App Management.

**Manual:**

1. Bump `version` in `package.json` (for example `0.0.10`).
2. Run `yarn build`.
3. Commit, tag it `erecord-v0.0.10`, and attach
   `build/bundle/e-record-0.0.10.zip` to a GitHub release.
4. Upload the zip in App Management, as described above.

### Merging a newer upstream Capture

```sh
git fetch https://github.com/dhis2/capture-app.git master
git merge FETCH_HEAD
```

Expect conflicts only in `package.json` (`name` and `version`), `d2.config.js`
and the few files listed in the 0.0.8 commits. Re-run the tests afterwards.
