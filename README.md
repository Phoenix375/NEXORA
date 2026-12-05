# NEXORA

A multi-course learning platform designed to bring course materials, assessments, study planning, AI-assisted learning, progress reviews, and music into one coherent study workspace.

## Project principles

- Build on a clean, maintainable architecture.
- Keep GitHub as the source of truth for application code and change history.
- Use Supabase for authentication, database, storage, and secure server-side functions.
- Use Vercel for milestone preview deployments and approved production releases.
- Keep secrets out of client-side code and enforce row-level security on user data.
- Prioritize working features, accessible interaction, and a calm, polished interface.

## Planned workspace

- Dashboard
- My Courses
- Study Calendar
- Objective Test
- Theory Test
- Practice & AI Tutor
- Review & Reports
- Solutions & Explanations
- Study Materials with global search
- Music Library
- Settings

## Infrastructure and services

- GitHub repository: https://github.com/Phoenix375/NEXORA
- Supabase project: `aqdaucnsyznmtlijswem`
- Deployment: Vercel previews and production
- OpenAI API: server-side AI capabilities through Supabase Edge Functions
- PostHog: privacy-conscious product analytics
- Context7: development-time documentation support (not a runtime dependency)
- Figma and Canva: design and visual asset workflows
- Google Calendar: optional study calendar synchronization

## Development documentation

See [Development Blueprint](docs/DEVELOPMENT_BLUEPRINT.md) for product scope, architecture, integrations, security, delivery phases, and acceptance criteria.

## Status

Infrastructure foundation initialized. The development blueprint is drafted for approval. Application implementation has not started.
