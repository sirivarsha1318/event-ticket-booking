# Test report

## Backend (Jest + coverage)
```

> event-ticket-booking-backend@1.0.0 test:coverage
> jest --coverage --coverageReporters=text --coverageReporters=html --coverageReporters=json-summary

PASS tests/events/search-events.test.ts (16.409 s)
PASS tests/events/create-event.test.ts (15.509 s)
PASS tests/events/manage-events.test.ts (12.786 s)
PASS tests/bookings/book-tickets.test.ts (10.908 s)
PASS tests/auth/register.test.ts (5.293 s)
PASS tests/bookings/cancel-booking.test.ts (7.267 s)
PASS tests/events/get-event.test.ts
PASS tests/events/list-events.test.ts
PASS tests/auth/login.test.ts
PASS tests/bookings/my-bookings.test.ts
PASS tests/auth/authentication.test.ts
PASS tests/health.test.ts
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |   95.26 |    83.65 |   97.14 |   95.58 |                   
 src                     |     100 |      100 |     100 |     100 |                   
  app.ts                 |     100 |      100 |     100 |     100 |                   
 src/lib                 |      92 |    66.66 |   86.66 |   91.66 |                   
  clock.ts               |      50 |      100 |       0 |      50 | 7                 
  dates.ts               |     100 |      100 |     100 |     100 |                   
  errors.ts              |     100 |      100 |     100 |     100 |                   
  jwt.ts                 |   84.61 |    66.66 |     100 |   84.61 | 15,36             
  prisma-errors.ts       |   66.66 |        0 |       0 |   66.66 | 6                 
  prisma.ts              |     100 |      100 |     100 |     100 |                   
  validation.ts          |     100 |      100 |     100 |     100 |                   
 src/middleware          |   94.73 |    83.33 |     100 |   94.73 |                   
  auth.ts                |     100 |      100 |     100 |     100 |                   
  error-handler.ts       |   71.42 |       50 |     100 |   71.42 | 14-15             
  validate.ts            |     100 |    83.33 |     100 |     100 | 12                
 src/modules/auth        |   93.87 |       75 |     100 |   93.87 |                   
  auth.controller.ts     |     100 |      100 |     100 |     100 |                   
  auth.routes.ts         |     100 |      100 |     100 |     100 |                   
  auth.schemas.ts        |     100 |      100 |     100 |     100 |                   
  auth.service.ts        |      88 |       75 |     100 |      88 | 42-45             
  password.ts            |     100 |      100 |     100 |     100 |                   
 src/modules/bookings    |   96.87 |       90 |     100 |     100 |                   
  bookings.controller.ts |     100 |      100 |     100 |     100 |                   
  bookings.routes.ts     |     100 |      100 |     100 |     100 |                   
  bookings.schemas.ts    |     100 |      100 |     100 |     100 |                   
  bookings.service.ts    |   95.45 |       90 |     100 |     100 | 44,89             
 src/modules/events      |   95.74 |    87.75 |     100 |   95.48 |                   
  events.controller.ts   |     100 |      100 |     100 |     100 |                   
  events.routes.ts       |     100 |      100 |     100 |     100 |                   
  events.schemas.ts      |     100 |     92.3 |     100 |     100 | 71                
  events.service.ts      |      92 |    86.11 |     100 |   91.17 | 40-43,123-126     
-------------------------|---------|----------|---------|---------|-------------------

Test Suites: 12 passed, 12 total
Tests:       138 passed, 138 total
Snapshots:   0 total
Time:        82.272 s
Ran all test suites.
```

## Frontend (Vitest)
```


 RUN  v5.1.2 /Users/sirivarsha/event-ticket-booking/frontend

 ✓ src/lib/rules.test.ts (6 tests) 2ms
 ✓ src/components/EventCard.test.tsx (4 tests) 56ms

 Test Files  2 passed (2)
      Tests  10 passed (10)
   Start at  15:10:59
   Duration  801ms (environment 72%, setup 14%, import 6%, tests 5%, transform 3%)

```
