import type { ExecutionContext } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common';
import type { Request } from 'express';

/**
 * Language tags from an `Accept-Language` header, most preferred first (RFC 9110 §12.5.4): by
 * quality, then header order. The wildcard and `q=0` entries are dropped; malformed ones too.
 */
export function parseAcceptLanguage(header: string | undefined): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.split(';').map((piece) => piece.trim());
      const q = params.find((param) => /^q=/i.test(param));
      return { tag, q: q === undefined ? 1 : Number(q.slice(2)), index };
    })
    .filter(({ tag, q }) => /^[A-Za-z]{1,8}(-[A-Za-z0-9]{1,8})*$/.test(tag) && q > 0 && q <= 1)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map(({ tag }) => tag);
}

/** The request's preferred languages, parsed from `Accept-Language`. */
export const AcceptedLanguages = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string[] =>
    parseAcceptLanguage(context.switchToHttp().getRequest<Request>().headers['accept-language']),
);
