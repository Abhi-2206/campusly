# Module Template Guide

Every backend module and frontend feature in Campusly follows this exact layout so teams work independently without stepping on each other.

---

## 1. Adding a Backend Module (`server/src/modules/<feature>/`)

Replace `<feature>` with your module name (e.g., `assignments`, `canteen`).

```text
server/src/modules/<feature>/
├── <feature>.validation.ts   # Zod schemas & inferred input types
├── <feature>.service.ts      # Business logic & Prisma queries (no req/res)
├── <feature>.controller.ts   # Parses req, calls service, returns sendSuccess()
└── <feature>.routes.ts       # Express Router + auth/role/validate middleware + Swagger JSDoc
```

### `<feature>.validation.ts`

```ts
import { z } from 'zod';

export const createExampleSchema = z.object({
  title: z.string().min(3).max(120),
});

export type CreateExampleInput = z.infer<typeof createExampleSchema>;
```

### `<feature>.service.ts`

```ts
import { prisma } from '../../config/db.js';
import type { CreateExampleInput } from './<feature>.validation.js';

export async function listExamples() {
  return prisma.example.findMany({ orderBy: { createdAt: 'desc' } });
}

export async function createExample(userId: string, input: CreateExampleInput) {
  return prisma.example.create({ data: { ...input, authorId: userId } });
}
```

### `<feature>.controller.ts`

```ts
import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as exampleService from './<feature>.service.js';

export async function getAll(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await exampleService.listExamples();
    sendSuccess(res, { data: items });
  } catch (err) {
    next(err);
  }
}
```

### `<feature>.routes.ts`

```ts
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './<feature>.controller.js';
import { createExampleSchema } from './<feature>.validation.js';

const router = Router();

router.use(authenticate);
router.get('/', controller.getAll);
router.post(
  '/',
  requireRole('TEACHER', 'ADMIN'),
  validate({ body: createExampleSchema }),
  controller.create,
);

export default router;
```

### Register the module (1 line)

In `server/src/modules/index.ts`, import and mount your router:

```ts
router.use('/<feature>', featureRouter);
```

---

## 2. Adding a Frontend Feature (`client/src/features/<feature>/`)

```text
client/src/features/<feature>/
├── api.ts                    # Axios API calls + TypeScript response types
├── <Feature>Page.tsx         # Page component using TanStack React Query
└── components/               # Optional feature-local UI components
```

### `api.ts`

```ts
import { api } from '../../lib/api';

export interface ExampleItem {
  id: string;
  title: string;
}

export async function fetchExamples(): Promise<ExampleItem[]> {
  const { data } = await api.get<{ data: ExampleItem[] }>('/<feature>');
  return data.data;
}
```

### `<Feature>Page.tsx`

```tsx
import { useQuery } from '@tanstack/react-query';
import { fetchExamples } from './api';

export default function ExamplePage() {
  const { data, isLoading } = useQuery({ queryKey: ['<feature>'], queryFn: fetchExamples });

  if (isLoading) return <p className="text-sm text-slate-500">Loading...</p>;
  return <div>{/* Render feature UI */}</div>;
}
```

### Register the route & sidebar item

1. Add your `<Route path="/<feature>" element={<ExamplePage />} />` inside the protected layout in `client/src/App.tsx`.
2. Add your nav entry in `client/src/components/layout/Sidebar.tsx`.

---

## 3. Rules to Avoid Conflicts

- Never import another module's internal files directly — communicate via services/shared DB models or HTTP/Socket events.
- Keep Zod validation at the HTTP boundary (`routes.ts`).
- Document endpoints with OpenAPI JSDoc comments in `<feature>.routes.ts` so `/api/docs` stays up to date.
