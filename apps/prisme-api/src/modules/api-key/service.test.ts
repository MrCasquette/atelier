import { expect, test } from 'bun:test';
import { granted, type PermissionSet, type Principal } from '@repo/auth';
import { delegatableScopes } from './service';

const perm = (over: Partial<PermissionSet> = {}): PermissionSet => ({
  canCreate: false,
  canRead: false,
  canUpdate: false,
  canDelete: false,
  selfOnly: false,
  ...over,
});

const principal = (authority: Principal<null>['authority']): Principal<null> => ({
  type: 'admin',
  authority,
  privileged: true,
  hasSubject: true,
  identity: null,
});

test('le propriétaire se voit offrir tout le vocabulaire, entités déclarées comprises, sans les clés', () => {
  const scopes = delegatableScopes(principal({ kind: 'total' }), ['article']);

  expect(scopes).toContain('read:content');
  expect(scopes).toContain('write:media');
  expect(scopes).toContain('write:entity:article');
  expect(scopes).not.toContain('read:api_key');
});

test('on n’offre que ce qu’on détient : « write » exige create, update et delete', () => {
  const authority = granted(
    new Map([
      ['content', perm({ canRead: true, canCreate: true, canUpdate: true, canDelete: true })],
      ['media', perm({ canRead: true, canCreate: true })],
    ]),
  );

  const scopes = delegatableScopes(principal(authority), ['article']);

  expect([...scopes].sort()).toEqual(['read:content', 'read:media', 'write:content']);
  expect(scopes).not.toContain('write:media');
  expect(scopes.some((scope) => scope.includes('entity:article'))).toBe(false);
});

test('un droit borné à ses propres lignes ne s’offre pas : une clé n’a pas de sujet', () => {
  const authority = granted(new Map([['content', perm({ canRead: true, selfOnly: true })]]));
  expect(delegatableScopes(principal(authority), [])).toEqual([]);
});
