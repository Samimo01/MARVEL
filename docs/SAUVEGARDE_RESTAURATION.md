# Sauvegarde et restauration Supabase – MARVEL

## 1. Objectif et organisation

Le projet MARVEL repose sur deux procédures complémentaires :

- **Sauvegarde Production :** automatisée et exécutée exclusivement sur le PC du responsable du projet.
- **Restauration :** procédure partagée avec les développeurs autorisés, permettant de restaurer une archive dans un environnement PostgreSQL local isolé.

Les configurations personnelles, identifiants et secrets ne sont jamais partagés dans Git.

## 2. Architecture générale

### 2.1. Sauvegarde Supabase Production

La sauvegarde de la base Production repose sur les éléments suivants :

- Source : base Supabase Production.
- Export avec `pg_dump`, au format PostgreSQL Custom (`.dump`).
- Périmètre sauvegardé : schéma `public`.
- Transfert direct vers Google Drive avec `rclone`, sans fichier dump temporaire sur le disque.
- Chiffrement via le remote `marvel-backup-crypt:`.
- Vérification de l'intégrité par comparaison de la taille et du SHA-256 de l'archive.
- Rétention : conservation des archives Production pendant 7 jours.
- Automatisation par le Planificateur de tâches Windows, tous les 3 jours à 02h00.

**Gestion du script et des accès :**

Le script de sauvegarde et sa configuration sont conservés exclusivement sur le PC du responsable. Ils ne sont pas distribués dans le dépôt Git.

Les autres développeurs ne doivent pas recevoir les identifiants Production, le fichier `infra/.env`, le fichier de secret DPAPI ou la configuration personnelle du responsable.

### 2.2. Restauration pour les développeurs autorisés

Chaque développeur autorisé peut restaurer une archive dans une base PostgreSQL locale isolée.

Prérequis :

- Docker Desktop.
- PowerShell.
- rclone installé et configuré.
- Un accès autorisé au Google Drive de sauvegarde.
- Une configuration personnelle permettant de déchiffrer le remote crypt.

Fichiers partagés dans le dépôt :

- `infra/scripts/restore-local.ps1`
- `infra/docker-compose.restore.yml`

La restauration locale ne nécessite aucune connexion à Supabase Production.

## 3. Fonctionnement de la sauvegarde Production

La sauvegarde Production est exécutée exclusivement sur le PC du responsable.

Le processus comprend les étapes suivantes :

1. Chargement du secret rclone protégé par DPAPI Windows.
2. Vérification de la configuration de connexion Production et distinction avec la base TEST.
3. Exécution de `pg_dump` dans un conteneur Docker PostgreSQL 17.
4. Transfert direct du flux de sauvegarde vers Google Drive chiffré.
5. Relecture de l'archive distante et vérification de sa taille et de son SHA-256.
6. Application de la politique de rétention de 7 jours.
7. Enregistrement des opérations dans un journal.

Le script et les commandes d'exécution de cette sauvegarde restent privés et ne font pas partie du dépôt partagé.

### Consultation des journaux

Sur le PC du responsable, les journaux sont conservés dans :

`infra/logs/`

Le dernier journal peut être consulté avec :

```powershell
Get-ChildItem ".\infra\logs\backup-stream-*.log" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1 |
    ForEach-Object { Get-Content $_.FullName -Tail 35 }
```

## 4. Sécurisation des secrets

Les règles suivantes s'appliquent à tous les environnements :

- Les informations de connexion personnelles sont conservées dans `infra/.env`.
- Le mot de passe de configuration rclone du responsable est protégé par DPAPI dans `%APPDATA%\MARVEL\rclone-config-pass.dpapi`.
- DPAPI protège le secret avec le compte Windows qui l'a créé.
- Chaque développeur doit utiliser ses propres accès et sa propre configuration rclone.
- Le fichier `infra/.env.restore` contient le mot de passe local du conteneur de restauration.
- Aucun secret, fichier `.env`, mot de passe ou fichier DPAPI ne doit être commité.

Les fichiers `.env` et `.env.restore` sont exclus de Git par `.gitignore`.

**Important :** les configurations personnelles ne doivent pas être copiées d'un ordinateur à un autre. Chaque développeur configure ses propres accès de manière sécurisée.

## 5. Planification automatique de la sauvegarde Production

La sauvegarde automatisée est planifiée uniquement sur le PC du responsable.

Tâche Windows :

`MARVEL - Sauvegarde Supabase Production`

| Paramètre | Valeur |
|---|---|
| Programme | `powershell.exe` |
| Script | Script personnel conservé localement, non versionné |
| Fréquence | Tous les 3 jours |
| Heure | 02h00 |
| Compte | Compte Windows du responsable |
| Exécution | Selon la configuration de sa session Windows |

Cette tâche est personnelle et n'est pas créée automatiquement chez les autres développeurs.

### Vérifier la tâche

```powershell
Get-ScheduledTask -TaskName "MARVEL - Sauvegarde Supabase Production"
```

### Consulter la dernière exécution

```powershell
Get-ScheduledTaskInfo -TaskName "MARVEL - Sauvegarde Supabase Production" |
    Format-List LastRunTime, LastTaskResult, NextRunTime
```

Un code `LastTaskResult : 0` indique une exécution réussie du point de vue du Planificateur de tâches Windows.

## 6. Guide de restauration locale pour les développeurs

### 6.1. Prérequis

Chaque développeur doit disposer de :

- Docker Desktop installé et opérationnel.
- PowerShell.
- rclone installé et configuré.
- Un accès autorisé au Google Drive de sauvegarde.
- Une configuration rclone personnelle donnant accès au remote chiffré `marvel-backup-crypt:`.

La configuration rclone et les secrets doivent rester personnels. Ils ne doivent pas être copiés depuis le PC du responsable.

### 6.2. Préparer le fichier de configuration local

Depuis la racine du dépôt MARVEL, créer le fichier personnel :

`infra/.env.restore`

Ce fichier doit contenir une variable :

```text
MARVEL_RESTORE_DB_PASSWORD=VOTRE_MOT_DE_PASSE_LOCAL
```

Utiliser un mot de passe fort et personnel.

Ne jamais communiquer cette valeur ni ajouter ce fichier à Git.

### 6.3. Créer et démarrer le conteneur PostgreSQL

Depuis la racine du dépôt, vérifier d'abord la configuration :

```powershell
docker compose --env-file ".\infra\.env.restore" -f ".\infra\docker-compose.restore.yml" config --quiet
```

Puis créer et démarrer le conteneur dédié :

```powershell
docker compose --env-file ".\infra\.env.restore" -f ".\infra\docker-compose.restore.yml" up -d
```

Le conteneur utilise les paramètres suivants :

| Paramètre | Valeur |
|---|---|
| Conteneur | `marvel-restore-local` |
| Image | `postgres:17-alpine` |
| Base | `marvel_restore` |
| Utilisateur | `restore_user` |
| Port local | `127.0.0.1:5434` |
| Volume | `marvel_restore_data` |

Cette base est isolée des bases de développement et de TEST.

### 6.4. Vérifier les prérequis

Vérifier les installations :

```powershell
docker --version
rclone version
```

Vérifier que le conteneur fonctionne :

```powershell
docker ps
```

Vérifier que le remote de sauvegarde est accessible :

```powershell
rclone lsf marvel-backup-crypt:
```

Cette commande doit afficher les archives accessibles au développeur.

### 6.5. Lancer la restauration

Depuis la racine du dépôt MARVEL :

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\infra\scripts\restore-local.ps1"
```

Le script de restauration :

1. Demande le mot de passe de configuration rclone si nécessaire.
2. Vérifie le conteneur et sa configuration.
3. Liste les archives Production reconnues.
4. Permet de sélectionner une archive.
5. Vérifie sa lisibilité avec `pg_restore --list`.
6. Crée une sauvegarde de sécurité de la base locale et vérifie sa lisibilité.
7. Demande une confirmation explicite avant toute modification.
8. Remplace le schéma `public` de la base locale.
9. Restaure les objets et les données.
10. Effectue des contrôles après restauration.

**Attention :** la restauration remplace le schéma `public` de `marvel_restore`. Il faut vérifier attentivement l'archive sélectionnée et la destination affichée avant de saisir `RESTORE`.

Le script est conçu pour cibler exclusivement :

- Conteneur : `marvel-restore-local`.
- Base : `marvel_restore`.

Ne pas modifier ses paramètres de destination pour pointer vers Production ou vers une autre base.

### 6.6. Vérifications après restauration

Après la restauration, contrôler notamment :

- Le nombre de tables.
- La présence des données.
- Les fonctions et les types ENUM.
- Les triggers et les contraintes.
- L'activation de RLS.
- Les extensions disponibles dans l'environnement cible.

Les extensions disponibles peuvent différer entre une instance PostgreSQL standard et Supabase.

## 7. Protection et distinction des environnements

Trois environnements doivent être distingués :

| Environnement | Conteneur ou service | Base / Port |
|---|---|---|
| Restauration locale | `marvel-restore-local` | `marvel_restore` / 5434 |
| Restauration de test locale | `marvel-restore-test` | Port 5433 |
| Supabase TEST | Instance Supabase distante | Connexion distante dédiée |

Avant toute opération de restauration vers Supabase TEST :

1. Vérifier que l'URL cible correspond bien à TEST.
2. Vérifier qu'elle est différente de Production.
3. Effectuer une sauvegarde de sécurité de TEST.
4. Ne jamais utiliser les identifiants Production comme destination.

**La Production ne doit jamais être utilisée comme destination de restauration.**

La procédure de restauration locale décrite dans ce document ne modifie ni Supabase Production ni Supabase TEST.

## 8. Tests et résultats obtenus

### 8.1. Restauration locale

Une restauration de l'archive Production suivante a été effectuée le 30/11/2026 :

`marvel_production_backup_20261130_120541.dump`

Résultats observés :

| Contrôle | Résultat |
|---|---:|
| Tables restaurées | 23 |
| Types ENUM | 15 |
| Fonctions | 4 |
| Triggers | 12 |
| Estimation des lignes | 209 |
| Tables avec RLS actif | 23 |
| Politiques RLS | 0 |
| Extensions présentes | 1 (`plpgsql`) |

La restauration locale a été effectuée dans `marvel-restore-local`, sans connexion à Supabase Production.

### 8.2. Restauration Supabase TEST

Une restauration vers Supabase TEST a également été validée après création d'une sauvegarde de sécurité préalable.

Les contrôles précédents ont relevé :

- 23 tables.
- 209 lignes.
- 15 types ENUM.
- 4 fonctions.
- 12 triggers.
- 23 tables avec RLS actif.
- 0 politique RLS dans le périmètre contrôlé.
- 5 extensions présentes dans cet environnement.

Les extensions peuvent différer entre les environnements. Les résultats de TEST ne doivent pas être confondus avec ceux du conteneur PostgreSQL local.

### 8.3. Dernier test de sauvegarde documenté

Le 30/11/2026 :

- Archive : `marvel_production_backup_20261130_011650.dump`
- Taille : 91 131 octets.
- SHA-256 : vérifié avec succès.
- Transfert Google Drive : réussi.
- Rétention : contrôlée.
- Résultat : `SUCCESS`.

La restauration locale du même jour a également été effectuée avec une archive plus récente, datée de 12h05.

## 9. Bonnes pratiques

- Ne jamais committer `infra/.env`, `infra/.env.restore`, les secrets ou les fichiers DPAPI.
- Ne jamais partager les identifiants Production.
- Réserver la sauvegarde automatisée Production au responsable du projet.
- Donner aux développeurs uniquement les accès nécessaires à la restauration.
- Vérifier la lisibilité de l'archive avant toute restauration.
- Effectuer une sauvegarde de sécurité avant une restauration TEST.
- Contrôler régulièrement les journaux de sauvegarde.
- Tester périodiquement la restauration locale.
- Vérifier systématiquement le conteneur et la base de destination avant une restauration.
- Ne jamais utiliser `docker compose down` sur l'ensemble du projet pour gérer le conteneur de restauration.

## 10. Conclusion

Le projet MARVEL dispose de deux procédures complémentaires :

- Une sauvegarde Supabase Production automatisée et centralisée sur le PC du responsable, avec transfert chiffré, vérification d'intégrité et rétention.
- Une procédure de restauration locale isolée, documentée et partagée avec les développeurs autorisés.

Cette organisation permet de protéger les identifiants Production tout en donnant à l'équipe les moyens de restaurer et de vérifier les archives dans un environnement local dédié, sans risque de modifier les bases distantes.