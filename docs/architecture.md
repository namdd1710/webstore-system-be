# Backend architecture

The API is a modular monolith. `AppModule` is the composition root; it loads configuration, the MongoDB module, and feature modules.

```text
src/
  infrastructure/persistence/mongoose/  # MongoDB connection
  modules/<feature>/
    domain/                              # Framework- and database-free rules
    application/                         # Use cases and ports, added with behavior
    infrastructure/                      # Mongoose schemas and repository adapters
    presentation/http/                   # Controllers and HTTP-specific validation
  common/                                # Cross-feature NestJS adapters
```

Feature dependencies point inward: HTTP adapters call application use cases; use cases depend on domain types and repository ports; infrastructure implements those ports. Mongoose schemas and query code stay under `infrastructure` and are never domain entities. Feature modules expose use cases or ports when another module needs them, not `MongooseModule` or database models.

The current code is still a scaffold, so empty layers are introduced only when a workflow is implemented. RBAC authorization flows from the NestJS guard through an application use case to a pure domain policy. Mongoose schemas stay in infrastructure, and the feature module exports the guard rather than database providers. MongoDB remains configured through `MONGODB_URI` in `infrastructure/persistence/mongoose/mongo-database.module.ts`.
