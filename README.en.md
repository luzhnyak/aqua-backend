**Read in Ukrainian: [TRACKER OF WATER](README.md).**<br />

**Link to** [FRONTEND](https://github.com/luzhnyak/aqua-frontend)

# TRACKER OF WATER

![Main page screenshot](https://github.com/luzhnyak/aqua-frontend/raw/main/src/images/Main_page.png)

## About the project:

TRACKER OF WATER: Take Care of Yourself and Your Health!

The Water Tracker is a project of a special application designed to simplify and improve the daily water consumption routine. The application is designed to easily track the amount of water you drink and set personalized goals to take care of your health. The water consumption tracker has a user-friendly and responsive interface that makes it easy to track your water intake without any extra effort.
Change your daily habits - download the tracker now!

The application project allows users to register their own profile, also using Google authorization.
An already registered user has the opportunity to:

- customize your profile, including adding and/or changing personal data and photo;
- use the built-in formula to calculate the daily water consumption rate, or set it at your own discretion;
- edit the daily water consumption rate;;
- add/edit/delete the amount of water you drink per day;
- track progress according to the chart in percentage of water drunk per day and per month.

This project is written in TypeScript in combination with React JS for the frontend and Node.js for the backend, combining these technologies for efficient and reliable development. Also, the application project is available in English and Ukrainian languages for global and inclusive use.

## Technologies used in the project

**Front-end**<br />
`TypeScript` `React` `ReduxToolkit` `ReduxPersist` `Axios` `HTML/CSS` `Formik`
`React Spring` `Swiper` `Clsx` `Chart.js` `i18next`

**Back-end**<br />
`Node.js` `Express` `Mongoose` `Swagger` `Cloudinary` `Joi` `Nodemailer` `MongoDB` `Google OAuth`

## The team of developers who worked on the project:

1. **Oleh Luzhniak** - Team leader. Responsible for: project structure, server deployment, technical guidance, routing, Google authorization, TypeScript implementation.
2. **Iryna Shevchenko** - Scrum master. Responsible for: water ratio panel, Add water and Edit water modals, animated loader.
3. **Anna Boichuk** - Front-end developer. Responsible for: today water list, month stats table, days general stats and water month chart.
4. **Anna Matsarska** - Front-end developer. Responsible for: API connection, state management implementation using redux and redux-persist, Footer and team members modal.
5. **Ihor Khorenko** - Back-end developer. Responsible for: API Endpoints for water, structuring the database, writing controllers for the total amount of water drunk, water consumed separately per day and per month.
6. **Halyna Lastivka** - Front-end developer. Responsible for: SignIn and SignUp pages.
7. **Viktoriia Lytvyn** - Front-end developer. Responsible for: edit daily water norm modal and welcome page.
8. **Daniil Chernov** - Back-end developer. Responsible for: API Endpoints for user authorization and consumer daily norm, Swagger, and token updates.
9. **Andrii Zaiats** - Full-stack developer. Responsible for: Swagger documentation, forgot password page and password reset page (backend + frontend), routing, animation, sending a verification email.
10. **Kateryna Bachkalo** - Front-end developer. Responsible for: Header, user settings modal and bilingual support.

## Mobile authentication

Existing web `/auth/google`, `/auth/google-redirect` and email requests remain compatible.
Mobile clients start `GET /auth/mobile/google` with a random `state` (16–256 URL-safe
characters), an S256 `code_challenge`, and `redirect_uri=myapp://auth`. The backend
uses a separate opaque Google state bound to these inputs. The Google callback returns
an opaque code and the original client state to the app. Only
`POST /auth/mobile/exchange` with `{ code, code_verifier, redirect_uri }` returns
`{ token, refreshToken }`. The verifier must be 43–128 RFC 7636 unreserved characters.
Wrong verifier/redirect, expired state/code and replay are rejected. Concurrent exchanges
have one winner. Tokens never travel in mobile callback URLs. Unknown or expired Google
state returns HTTP 400; valid bound provider failures redirect with `error` and `state`.
A consumed code must be replaced by restarting sign-in if token issuance fails.

Optional `client: "mobile"` in `/users/register`, `/users/verify` and
`/users/forgot-password` selects `myapp://verify/<token>` or
`myapp://update-password/<token>`. Omit it to keep the existing web links.

Deployment configuration (names only; never commit credential values):

- `MOBILE_APP_URL`: application scheme root, default `myapp://`. Only the exact
  `${MOBILE_APP_URL}auth` OAuth redirect is accepted; arbitrary URLs/paths/query strings
  are rejected. Email links use the same root. Keep it aligned with the native build.
- `BASE_URL`: externally reachable HTTPS API base URL, without trailing slash.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: configured Google web OAuth credentials.
  Register `${BASE_URL}/auth/mobile/google-redirect` as an authorized redirect URI
  in Google Console in addition to the existing web callback.
- `DB_HOST`: MongoDB connection. Allow the new `mobileauths` collection and ensure
  unique `{ key: 1 }` and TTL `{ expiresAt: 1 }` (`expireAfterSeconds: 0`) indexes exist.
  OAuth state expires after 5 minutes; exchange codes after 60 seconds. Every lookup
  checks expiry before TTL background cleanup. Records contain hashed opaque keys and
  the minimal verified Google profile, never session tokens. Do not log callback queries.
- `SECRET_KEY`, `JWT_EXPIRES`, `REFRESH_SECRET_KEY`, `REFRESH_SECRET_EXPIRES`:
  existing JWT configuration; use real secrets in deployment.
- `META_MAIL`, `META_PASS`: existing outbound mail configuration.
- `FRONTEND_URL`: existing web email/OAuth destination, unaffected by mobile requests.

`npm test -- --runInBand` uses mocked MongoDB, Google and mail transports; no external
requests are made. Native deep links require an installed build with the configured
scheme. Real Google/mail credentials, a test backend deployment and Android/iOS device
checks remain integration prerequisites; Expo Go does not validate the custom scheme.
