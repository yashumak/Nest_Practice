# NestJS Cron Job Practice Module

This backend-only exercise demonstrates NestJS scheduling and a small automated
task manager. It does **not** configure MongoDB: the starter app had no database
connection, so tasks, temporary records, execution counts, and logs live in
memory and disappear when the process restarts.

## Install and run

The dependencies are already declared in `package.json`:

```powershell
npm install
npm run start:dev
```

In another terminal:

```powershell
npm run build
npm test
npm run test:e2e
```

Configuration is read from the process environment when the app starts:

| Variable                 | Default          | Purpose                                           |
| ------------------------ | ---------------- | ------------------------------------------------- |
| `PORT`                   | `3000`           | HTTP port                                         |
| `CRON_TIME_ZONE`         | `UTC`            | Time zone for cron schedules, e.g. `Asia/Kolkata` |
| `CRON_CUSTOM_EXPRESSION` | `0 */15 * * * *` | Six-field expression for the custom summary job   |

PowerShell example:

```powershell
$env:CRON_TIME_ZONE = "Asia/Kolkata"
$env:CRON_CUSTOM_EXPRESSION = "*/30 * * * * *"
npm run start:dev
```

The custom example above runs every 30 seconds. The scheduler reads environment
variables once at startup; restart the app after changing them. Invalid custom
cron expressions fail during startup instead of silently disabling that job.

## Project structure

```text
src/
├── cron/
│   ├── cron.module.ts
│   ├── cron.controller.ts
│   ├── cron.service.ts
│   ├── cron.scheduler.ts
│   ├── cron.dto.ts
│   ├── cron.interfaces.ts
│   └── cron.service.spec.ts
├── app.controller.ts
├── app.controller.spec.ts
├── app.module.ts
├── app.service.ts
└── main.ts
test/
└── app.e2e-spec.ts
```

## What each file does

- [src/app.module.ts](./src/app.module.ts) is the root Nest module. It imports
  `ScheduleModule.forRoot()` exactly once to start Nest's scheduler infrastructure,
  then imports `CronModule`. `forRoot()` enables discovery of scheduling
  decorators on providers.
- [src/main.ts](./src/main.ts) creates the Nest app, installs a global
  `ValidationPipe`, and enables OS-signal shutdown hooks. `transform` converts
  request values into DTO instances; `whitelist` strips unknown fields;
  `forbidNonWhitelisted` rejects unexpected inputs instead. The shutdown hooks
  allow Nest lifecycle methods to run when the process is asked to stop.
- [src/cron/cron.module.ts](./src/cron/cron.module.ts) groups the cron API and
  providers into a feature module. Nest constructs and injects `CronService`
  and `CronScheduler` because they are listed as providers.
- [src/cron/cron.controller.ts](./src/cron/cron.controller.ts) maps HTTP routes
  to scheduler operations. Its constructor receives `CronScheduler` through
  dependency injection; it does not construct its own scheduler. It converts
  execution failures and concurrent-run skips to HTTP 500 and 409 responses.
- [src/cron/cron.scheduler.ts](./src/cron/cron.scheduler.ts) owns all schedule
  definitions, named decorated handlers, the dynamic job registration, and
  start/stop/manual-run behavior. `@Cron` registers cron handlers,
  `@Interval` registers a repeating millisecond timer, and `@Timeout` registers
  a one-time timer. `CronExpression` provides readable common expressions.
  `waitForCompletion` avoids overlapping ticks for that cron job.
- [src/cron/cron.service.ts](./src/cron/cron.service.ts) implements task actions
  and shared execution tracking. `@Injectable()` lets Nest provide it to the
  scheduler. `Logger` writes job messages, errors, and durations. Errors are
  caught per execution, recorded as failed, and do not escape the scheduled
  callback to crash the app. A per-job in-memory guard skips another run while
  that job is still executing.
- [src/cron/cron.dto.ts](./src/cron/cron.dto.ts) validates route job names and
  the optional log limit. `class-validator` decorators check values;
  `class-transformer` decorators trim job names and convert the `limit` query
  string to a number before validation.
- [src/cron/cron.interfaces.ts](./src/cron/cron.interfaces.ts) defines the
  TypeScript shapes for tasks, temporary records, schedules, statuses, and logs.
  Interfaces provide compile-time safety but do not validate incoming HTTP data.
- [src/app.controller.ts](./src/app.controller.ts) and
  [src/app.service.ts](./src/app.service.ts) replace the starter Hello World
  response with a small API overview at `GET /`.
- [src/cron/cron.service.spec.ts](./src/cron/cron.service.spec.ts) tests success,
  error capture, and duplicate-execution prevention.
- [src/app.controller.spec.ts](./src/app.controller.spec.ts) tests the root
  overview. [test/app.e2e-spec.ts](./test/app.e2e-spec.ts) covers the overview,
  job listing, and manual job execution over HTTP.

### Dependency injection and execution flow

```text
ScheduleModule.forRoot()
        │ discovers @Cron / @Interval / @Timeout provider methods
        ▼
CronScheduler ──scheduled tick──► CronService.executeJob()
        ▲                               │
        │ controller injects it         ├─ update task data in memory
        │                               ├─ record status and duration
        └──── CronController ◄──────────┘
                  ▲
                  └── HTTP request after global validation
```

The scheduler is the trigger; the service is the worker. The same service
execution wrapper is used for scheduled and manual work, so both paths update
the same status counters and logs. `SchedulerRegistry` is the Nest API for
looking up and controlling jobs registered at runtime. Nest does not expose a
separate `CronJobRegistry`; the runtime custom schedule uses `CronJob` from the
`cron` package and registers it in `SchedulerRegistry`.

## Schedules included

Cron expressions here have **six fields**: seconds, minutes, hours, day of
month, month, day of week. The configured time zone applies to cron jobs, not
to the underlying interval/timeout timers.

| Job name                    | Schedule                                    | What it demonstrates                                                            |
| --------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------- |
| `every-second-heartbeat`    | Every second                                | `CronExpression.EVERY_SECOND`                                                   |
| `sample-task-generator`     | Every 5 seconds                             | `CronExpression.EVERY_5_SECONDS`; creates a pending task and a temporary record |
| `pending-task-check`        | Every minute                                | `CronExpression.EVERY_MINUTE`; counts pending tasks                             |
| `overdue-task-mark`         | Every 5 minutes                             | `CronExpression.EVERY_5_MINUTES`; marks tasks past due as overdue               |
| `temporary-record-cleanup`  | Every 5 minutes                             | `CronExpression.EVERY_5_MINUTES`; deletes expired temporary records             |
| `hourly-task-summary`       | Every hour                                  | `CronExpression.EVERY_HOUR`                                                     |
| `daily-midnight-summary`    | Daily at midnight                           | `CronExpression.EVERY_DAY_AT_MIDNIGHT`                                          |
| `daily-9am-reminder`        | Daily at 9:00 AM                            | `CronExpression.EVERY_DAY_AT_9AM`                                               |
| `monday-weekly-summary`     | Monday at midnight                          | `0 0 0 * * 1`                                                                   |
| `custom-task-summary`       | Env-configured; every 15 minutes by default | A `CronJob` added to `SchedulerRegistry` at module startup                      |
| `scheduler-health-interval` | Every 15 seconds                            | `@Interval`                                                                     |
| `startup-warmup`            | Once, 10 seconds after startup              | `@Timeout`                                                                      |

Each cron task has a unique registry name. The custom job is dynamic because
the app constructs it from the environment at runtime, adds it to
`SchedulerRegistry`, and starts/stops it like any other cron job.

## API and Postman walkthrough

Start the app and use `http://localhost:3000`. For the POST examples, choose
**Body → none** in Postman; the job name is in the URL.

### 1. List scheduled jobs

```http
GET http://localhost:3000/cron/jobs
```

Example shape:

```json
{
  "message": "Scheduled jobs registered in this application.",
  "jobs": [
    {
      "name": "sample-task-generator",
      "schedule": "Every 5 seconds",
      "type": "cron",
      "description": "Creates one sample task and a temporary record.",
      "isRunning": true,
      "execution": {
        "jobName": "sample-task-generator",
        "runs": 0,
        "failures": 0,
        "skipped": 0,
        "isRunning": false
      }
    }
  ]
}
```

The endpoint returns all 12 job definitions; the abbreviated response above
shows one entry.

### 2. Inspect status and logs

```http
GET http://localhost:3000/cron/status
GET http://localhost:3000/cron/logs?limit=20
```

`limit` defaults to 20 and must be an integer from 1 to 100. A log entry
contains the job name, `success` / `failed` / `skipped` state, ISO start and
finish timestamps, elapsed milliseconds, and an optional error/skip message.
These records are process memory and the log retains only the newest 100 runs.
In `/cron/status`, `isRunning` means the handler is executing now; `isScheduled`
means the timer is enabled. `/cron/jobs` uses `isRunning` to show whether its
schedule is enabled.

### 3. Run a job manually

```http
POST http://localhost:3000/cron/run/sample-task-generator
```

Expected response (timestamps and duration vary):

```json
{
  "message": "Job \"sample-task-generator\" ran successfully.",
  "execution": {
    "jobName": "sample-task-generator",
    "state": "success",
    "startedAt": "2026-12-24T18:30:00.000Z",
    "finishedAt": "2026-12-24T18:30:00.002Z",
    "durationMs": 2
  }
}
```

Other useful manual calls:

```http
POST http://localhost:3000/cron/run/overdue-task-mark
POST http://localhost:3000/cron/run/temporary-record-cleanup
POST http://localhost:3000/cron/run/daily-midnight-summary
```

Generated tasks are due 30 seconds after creation; the associated temporary
record expires after 15 seconds. Run cleanup manually after 15 seconds to see a
record deleted; run the overdue job manually after 30 seconds to see a task
marked overdue. These durations are deliberately short for practice. The
normal scheduled cleanup/overdue checks still run every five minutes.

### 4. Stop and start a cron job

```http
POST http://localhost:3000/cron/stop/sample-task-generator
GET  http://localhost:3000/cron/jobs
POST http://localhost:3000/cron/start/sample-task-generator
```

After stop, the job's `isRunning` property is `false`, and it no longer creates
tasks on its five-second schedule. Starting it again resumes future ticks; it
does not run immediately. `@Interval` and `@Timeout` entries are listed for
learning but are not controllable through these two endpoints. Trying to stop
one returns HTTP 400. An unknown name returns HTTP 404; an invalid name or
`limit` returns HTTP 400. A manual run that overlaps an existing run returns
HTTP 409.

### Expected terminal output

The heartbeat runs every second, so it intentionally produces frequent log
lines in this exercise. Example:

```text
[Nest] ... LOG [CronService] Job "every-second-heartbeat" success in 0ms.
[Nest] ... LOG [CronService] Created task-1; due at ...
[Nest] ... LOG [CronService] Job "sample-task-generator" success in 1ms.
[Nest] ... LOG [CronService] Pending task check found 1 pending task(s).
```

Use `/cron/status` to watch counters change without relying on terminal timing,
and `/cron/logs` to inspect individual runs. To test daily schedules quickly,
set `CRON_CUSTOM_EXPRESSION` to a seconds-based expression such as
`*/10 * * * * *`, restart, and watch `custom-task-summary`. You can also use
the manual-run endpoint instead of waiting.

## Data storage, MongoDB, and production limits

No MongoDB connection was present in the starter project, so this module does
not add one or change database setup. `CronService` currently acts as a simple
in-memory repository. On restart or crash:

- The process-local tasks, temporary records, execution counters, and logs are
  lost.
- Decorated schedules and the dynamic custom job are registered again when the
  app starts. Missed run times are not replayed.
- Graceful shutdown calls Nest lifecycle hooks; a hard crash cannot run cleanup.

To persist tasks, use the project's existing database module if one is added:
inject its repository/model into a task repository/service and replace the
array operations in `CronService` with database reads and atomic updates. If
there is no existing MongoDB configuration and persistence is required, add
`@nestjs/mongoose`/Mongoose connection configuration deliberately as a separate
infrastructure change. Do not treat this sample's memory as persistence.

`executeJob` prevents overlapping invocations with the same name **inside one
Node.js process**. The cron package's `waitForCompletion` option also prevents
that decorated cron job from starting a concurrent tick. Neither is a
distributed lock. Two server instances each have their own timer and can
execute the same task.

Production jobs should be idempotent: running them again should not create a
second side effect. For example, atomically update a task from `pending` to
`overdue` only when it is still pending, or store a unique operation key with a
unique database index. Multi-instance workers need a shared database lock,
lease, or queue with atomic claiming and retries. Be careful to release leases
after errors and to set a bounded lease expiration.

Use BullMQ with Redis (or a durable workflow system) when jobs need persistence,
retries, backoff, delayed jobs, queue visibility, rate limits, concurrency
controls, or multiple worker processes. Nest cron is appropriate for
lightweight periodic triggers in a process whose missed ticks are acceptable.
For long-running work, let cron enqueue a short job and let a worker process
bounded batches; do not hold a timer callback for an unbounded operation.

## Interview questions to practice

1. **What does `ScheduleModule.forRoot()` do?** It initializes Nest's scheduler
   and enables discovery of scheduled-method metadata from providers.
2. **How is a cron expression different from `@Interval`?** Cron expresses
   calendar fields and can use a time zone; an interval repeats after a fixed
   millisecond delay. A timeout runs once.
3. **What does `SchedulerRegistry` provide?** Runtime lookup, registration,
   listing, and removal of named cron jobs, intervals, and timeouts.
4. **Do Nest cron jobs persist across restarts?** No. Their definitions are
   recreated at startup; missed runs are not durably queued.
5. **How does this module avoid simultaneous duplicate work?** It skips
   overlapping work with a process-local per-job guard and uses
   `waitForCompletion`; neither coordinates multiple instances.
6. **Why should a scheduled operation be idempotent?** A retry, duplicate
   scheduler, or crash/restart can cause the operation to be attempted more
   than once; idempotency protects data from duplicate side effects.
7. **When would you use BullMQ instead?** When jobs need persistence, retries,
   delayed delivery, worker scaling, or operational queue controls.
8. **What does the global `ValidationPipe` protect here?** It transforms and
   validates route/query values so malformed names and limits are rejected
   before the controller uses them.

## Five additional practice challenges

1. Add a task repository backed by the database already used by your app and
   write tests against a temporary database.
2. Add a validated endpoint to create a task with a chosen due time, then add a
   job that claims overdue tasks atomically.
3. Add structured log correlation IDs and report success rate and average
   duration per job.
4. Add a BullMQ queue and move task processing out of the cron callback; test
   retry and backoff behavior.
5. Run two app instances and implement a shared lease/lock; verify that only
   one instance claims each task, including after a worker crash.
