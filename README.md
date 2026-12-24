# NestJS Practice Projects

A collection of three independent NestJS backend projects for practicing API development, authentication, and scheduled jobs. Each project has its own dependencies, configuration, and test commands.

## Projects

| Project | Description |
| --- | --- |
| [`backend_api`](./backend_api/) | Movie API using NestJS and MongoDB, organized with feature modules, controllers, services, DTOs, and Mongoose schemas. |
| [`Nest_api`](./Nest_api/) | MongoDB-backed authentication and profile API with JWT authentication, password hashing, configuration validation, rate limiting, secure headers, and optional Swagger docs. |
| [`cron`](./cron/) | Scheduled-job practice API with named jobs, input validation, manual controls, execution metrics, and in-memory task management. See the [cron practice guide](./cron/CRON_PRACTICE_GUIDE.md). |

## Requirements

- Node.js and npm
- MongoDB for `backend_api` and `Nest_api`

Install and run each project from its own directory. There is no root-level npm package.

## Configuration

Create a local `.env` file in each MongoDB-backed project. Do not commit credentials.

For `backend_api`, provide:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/movies
PORT=3000
```

For `Nest_api`, provide:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/nest_api
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_TTL_SECONDS=900
PORT=3001
NODE_ENV=development
```

`Nest_api` also supports `CORS_ORIGINS` and `SWAGGER_ENABLED`; see its configuration in [`app.module.ts`](./Nest_api/src/app.module.ts). The `cron` app does not require MongoDB and listens on port `3000` by default; set `PORT` in the environment to change it.

## Install, run, and test

Run these commands from the corresponding project directory (`backend_api`, `Nest_api`, or `cron`):

```bash
npm ci
npm run start:dev
```

Run the available checks from that same directory:

```bash
npm test
npm run test:e2e
npm run build
npm run lint
```

The projects are independent, so use different ports if you run multiple apps at the same time.
