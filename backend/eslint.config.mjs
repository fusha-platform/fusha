import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      'legacy/**',
      'packages/shared/src/generated/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    files: ['**/*.ts'],
    languageOptions: {
      // Nest resolves constructor injection from decorator metadata, so injected classes
      // must stay value imports.
      parserOptions: { emitDecoratorMetadata: true, experimentalDecorators: true },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { disallowTypeAnnotations: false }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  // Modular-monolith boundaries: the two API surfaces are composed only by apps/server, never
  // import each other, and shared packages never depend on an app.
  {
    files: ['apps/customer_api/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/management_api/**'],
              message: 'API surfaces must not import each other.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/management_api/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/customer_api/**'],
              message: 'API surfaces must not import each other.',
            },
          ],
        },
      ],
    },
  },
  // Inside the Management API, the Provider Dashboard and Platform Admin Dashboard routes are
  // independent (ADR-0002) and never import each other.
  {
    files: ['apps/management_api/src/provider/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/platform_admin/**'],
              message: 'Provider routes must not import Platform Admin routes.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/management_api/src/platform_admin/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/provider/**'],
              message: 'Platform Admin routes must not import Provider routes.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/apps/**'],
              message: 'Shared packages must not import an API application.',
            },
          ],
        },
      ],
    },
  },
);
