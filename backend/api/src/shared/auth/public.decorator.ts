import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_ROUTE = 'fusha:isPublicRoute';

/** Marks a route or controller as intentionally reachable without authentication. Everything else is denied. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_ROUTE, true);
