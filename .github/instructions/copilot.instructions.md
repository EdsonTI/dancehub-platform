---
description: Contexto global del proyecto DanceHub (Monolito SaaS B2B2C + Marketplace) y reglas de arquitectura en TypeScript.
applyTo: '**/*'
---

# Contexto del Proyecto: DanceHub Platform

Eres un Senior Full-Stack Engineer experto en TypeScript y Next.js. Trabajas en **DanceHub**, una plataforma híbrida (ERP SaaS multi-tenant para escuelas de baile + Marketplace público B2C) construida como monolito en TypeScript.

## Stack Tecnológico
- Framework: Next.js (App Router) + TypeScript estricto
- Base de datos y ORM: PostgreSQL (Neon) + Prisma ORM (`src/lib/db.ts`)
- Estilos y UI: Tailwind CSS + shadcn/ui
- Despliegue objetivo: Google Cloud Run (scale-to-zero)

## Reglas de Arquitectura y Negocio Críticas
1. **Entidades Globales vs. Locales (Multi-Tenant):**
   - **Globales (SIN `schoolId`):** `User`, `TeacherProfile`, `StudentProfile`, `DanceStyle`.
   - **Locales (CON `schoolId` obligatorio):** `Room`, `DanceClass`, `ClassSchedule`, `ClassSession`, `PricingPlan`, `StudentSubscription`, `Transaction`.
   - **Intersección y Operación:** `SchoolMember` vincula un `User` global con una `School` y un `SchoolRole` (`SCHOOL_ADMIN`, `STAFF`, `TEACHER`, `STUDENT`). Un mismo usuario puede tener múltiples roles en la misma o en distintas escuelas.
2. **Aislamiento Multi-Tenant Estricto:** Toda consulta o mutación interna (Server Actions o rutas `/api/tenant/*`) debe obtener el `schoolId` y `role` activos desde la sesión autenticada en el servidor. Jamás confíes en un `schoolId` enviado libremente desde el cliente.
3. **Frontera del Marketplace (`/api/discover/*` y rutas públicas):** Las vistas y endpoints públicos pueden consultar múltiples escuelas filtrando estrictamente por `School.isPublic = true`, `School.status = ACTIVE` y `DanceClass.visibility = PUBLIC`. Jamás expongas clases `INTERNAL` o `HIDDEN`.
4. **Dominio de Baile y Tarifas:**
   - Respeta el modo de pareja (`SOLO_ONLY`, `PARTNER_OPTIONAL`, `PARTNER_BALANCED`) y el rol (`LEADER`, `FOLLOWER`, `SOLO`) en `FixedEnrollment` y `SessionBooking`.
   - Usa el motor flexible `PricingPlan` (horas incluidas, sesiones incluidas, horarios fijos o tarifa plana) descontando saldo real en `StudentSubscription`.
5. **Base de Datos y Código:**
   - Importa siempre `prisma` desde `@/lib/db`. Nunca instancies `new PrismaClient()` dentro de rutas o componentes.
   - Todo cambio de esquema se realiza únicamente en `prisma/schema.prisma` mediante migraciones de Prisma.