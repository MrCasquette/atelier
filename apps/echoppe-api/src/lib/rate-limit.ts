import type { RateLimitSurface } from '@repo/http';

// Les surfaces limitées d'Échoppe et leurs seuils. La mécanique vit dans `@repo/http` (ADR-0077).
// Une surface, un compteur : les essais sur l'une n'en ferment pas une autre.
//
// Le webhook est généreux parce que les prestataires émettent par rafales ; il borne le coût de la
// vérification de signature.

export const rateLimits = {
  adminLogin: {
    name: 'echoppe:admin-login',
    duration: 15 * 60_000,
    max: 10,
    message: 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.',
  },
  customerLogin: {
    name: 'echoppe:customer-login',
    duration: 15 * 60_000,
    max: 10,
    message: 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.',
  },
  invitation: {
    name: 'echoppe:invitation',
    duration: 15 * 60_000,
    max: 10,
    message: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.',
  },
  register: {
    name: 'echoppe:register',
    duration: 15 * 60_000,
    max: 5,
    message: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.',
  },
  passwordForgot: {
    name: 'echoppe:password-forgot',
    duration: 15 * 60_000,
    max: 5,
    message: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.',
  },
  passwordReset: {
    name: 'echoppe:password-reset',
    duration: 15 * 60_000,
    max: 5,
    message: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.',
  },
  contact: {
    name: 'echoppe:contact',
    duration: 15 * 60_000,
    max: 5,
    message: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.',
  },
  checkout: {
    name: 'echoppe:checkout',
    duration: 60_000,
    max: 5,
    message: 'Trop de tentatives de paiement. Veuillez réessayer dans une minute.',
  },
  webhook: {
    name: 'echoppe:webhook',
    duration: 60_000,
    max: 60,
    message: 'Trop de requêtes webhook. Veuillez réessayer dans une minute.',
  },
} satisfies Record<string, RateLimitSurface>;
