---
name: code-standards
description: Guidelines for coding standards, best practices, and code quality.
---

# Code Standards Skill

This skill outlines the coding standards and best practices for the Home Finance Hub project.

## General Principles

1.  **Consistency**: Follow the existing coding style and conventions.
2.  **Readability**: Write code that is easy to read and understand. Use meaningful variable names.
3.  **Modularity**: Keep functions and components small and focused on a single responsibility.
4.  **Error Handling**: Handle errors gracefully and provide informative error messages.
5.  **Documentation Sync**: Before developing a feature or refactoring, ALWAYS read the relevant architecture and feature documents in the `docs/` folder (e.g., `docs/overview.md`, `docs/features/*.md`). If your code changes affect the architecture, DB schema, or logic flow, you MUST update the corresponding `docs/` files to keep them in sync with the codebase.

## Backend (Python)

-   Follow PEP 8 style guide.
-   Use type hints for all function arguments and return values.
-   Use `decimal.Decimal` for monetary values where precision is critical (e.g., in database models), but be mindful of JSON serialization (convert to `float` or `int` for API responses).
-   Use `pydantic` models for data validation and serialization.
-   Use `async/await` for asynchronous operations (e.g., database calls, external APIs).

## Frontend (TypeScript/React)

-   Use TypeScript for all new components and functions.
-   Use functional components with hooks.
-   Use Tailwind CSS for styling. avoid inline styles.
-   Use `lucide-react` for icons.
-   Follow the "Container/Presentational" pattern where appropriate, but prefer co-locating logic with components for simplicity in this project.
-   Ensure responsive design for mobile and desktop.

## Testing

-   Write unit tests for critical business logic.
-   Use `pytest` for backend testing.
-   Use manual browser verification for UI changes.

## Database

-   Use descriptive table and column names.
-   Use appropriate data types (e.g., `DECIMAL` for money, `TIMESTAMP` for dates).
-   Use foreign keys to enforce referential integrity.
-   Include migration scripts for schema changes.
