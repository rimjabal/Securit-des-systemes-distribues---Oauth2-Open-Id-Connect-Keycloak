import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { GATEWAY_URL } from './app.settings';
import { AuthService } from './auth.service';

/** Ajoute le jeton Keycloak aux requêtes envoyées à la gateway, et seulement à celles-ci. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(GATEWAY_URL + '/')) {
    return next(req);
  }
  return from(inject(AuthService).getToken()).pipe(
    switchMap(token => next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })))
  );
};
