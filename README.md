# Sécurité des systèmes distribués – OAuth2, OpenID Connect et Keycloak

Application e-commerce en microservices (Spring Boot, Spring Cloud, Angular) dont la gateway est protégée par Keycloak : chaque requête doit porter un jeton JWT émis par le realm `ecom-realm`.

## Contenu

| Élément | Rôle |
|---|---|
| `docker-compose.yml` | Keycloak 19.0.2 sur le port 8080, avec import automatique du realm |
| `keycloak/realms/ecom-realm.json` | Realm, rôles `USER` / `ADMIN`, clients et utilisateurs de test |
| `partie2-ecom-secured/` | Microservices et frontend Angular ([README détaillé](partie2-ecom-secured/README.md)) |
| `partie2-ecom-secured/ecom-web-app` | Client Angular : connexion Keycloak (PKCE), envoi du jeton à la gateway, déconnexion |
| `partie2-ecom-secured/gateway-service` | Resource server OAuth2 : validation du JWT et conversion des rôles du realm (`SecurityConfig`) |

Les identifiants présents dans le dépôt sont des valeurs de démonstration, à ne pas utiliser en production.

## Lancement

```powershell
docker compose up -d
cd partie2-ecom-secured
mvn clean package -DskipTests
```

Démarrer ensuite, dans l'ordre : `discovery-service`, `config-service`, `customer-service`, `inventory-service`, `billing-service`, `gateway-service`. Les trois services métier se lancent avec l'option `--spring.data.rest.base-path=/` :

```powershell
java -jar customer-service/target/customer-service-0.0.1-SNAPSHOT.jar --spring.data.rest.base-path=/
```

Puis le frontend :

```powershell
cd ecom-web-app
npm install
npm start
```

Ouvrir <http://localhost:4200/customers> : Keycloak demande la connexion (utilisateurs de test `user1` ou `admin`, voir `ecom-realm.json`).

> Si Keycloak s'arrête au démarrage avec une `NullPointerException` dans `CgroupV2Subsystem` (Docker Desktop récent), ajouter la variable d'environnement `JAVA_OPTS_APPEND: "-XX:-UseContainerSupport"` au service `keycloak`.

## Captures d'écran

Résultats obtenus en exécutant le projet en local. Les captures 5 et 6 sont des rendus en image de la sortie réelle des commandes. Le port 8080 étant occupé, Keycloak a été exposé sur le port 8180 pour les captures 2 à 6.

### 1. Page de connexion du realm

![Page de connexion Keycloak](screenshots/01-keycloak-login.png)

### 2. Clients OpenID Connect

![Clients du realm](screenshots/02-keycloak-clients.png)

### 3. Rôles du realm

![Rôles du realm](screenshots/03-keycloak-roles.png)

### 4. Utilisateurs

![Utilisateurs du realm](screenshots/04-keycloak-users.png)

### 5. Obtention et contenu du jeton JWT

![Jeton JWT](screenshots/05-jeton-jwt.png)

### 6. Accès à la gateway : 401 sans jeton, 200 avec jeton

![Gateway protégée](screenshots/06-gateway-401-200.png)

### 7. Services enregistrés dans Eureka

![Eureka](screenshots/07-eureka.png)

### 8. Angular : clients, avec l'utilisateur connecté

![Page clients](screenshots/08-angular-customers.png)

### 9. Angular : détail d'une facture

![Détail d'une facture](screenshots/09-angular-bill-details.png)

## Limites actuelles

- Les rôles `USER` et `ADMIN` sont transmis et affichés, mais aucune route n'est encore réservée à `ADMIN`.
- Seule la gateway vérifie le jeton ; les ports des microservices restent accessibles directement.
