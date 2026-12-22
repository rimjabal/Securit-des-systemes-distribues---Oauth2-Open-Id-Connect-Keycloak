import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_CONFIG } from './app.settings';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = new Keycloak(KEYCLOAK_CONFIG);

  /** Redirige vers la page de connexion Keycloak si l'utilisateur n'est pas connecté. */
  async init(): Promise<void> {
    await this.keycloak.init({
      onLoad: 'login-required',
      pkceMethod: 'S256',
      checkLoginIframe: false
    });
  }

  get username(): string {
    return this.keycloak.tokenParsed?.['preferred_username'] ?? '';
  }

  get roles(): string[] {
    return this.keycloak.realmAccess?.roles ?? [];
  }

  /** Retourne un jeton d'accès valide, renouvelé s'il expire dans moins de 30 secondes. */
  async getToken(): Promise<string> {
    try {
      await this.keycloak.updateToken(30);
    } catch (err) {
      await this.keycloak.login();
      throw err;
    }
    return this.keycloak.token!;
  }

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: window.location.origin + '/' });
  }
}
