# NestJS Practice Projects

This folder is for practicing NestJS concepts through two backend projects, using production-oriented patterns.

## Projects

- **`backend_api`** — A movie API built with NestJS and MongoDB. It uses a feature module organized into controllers, services, DTOs, and Mongoose schemas.
- **`Nest_api`** — An authentication and profile API built with NestJS and MongoDB. It adds JWT authentication, password hashing, validated configuration, rate limiting, secure headers, and API documentation.

## Architecture

Both projects use NestJS's modular architecture: controllers handle HTTP requests, services contain application logic, and DTOs and schemas define and validate data. The projects are organized independently so each can be developed and run on its own.
