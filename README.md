# Toolocal Redact — caviardage de PDF pour Nextcloud

Caviardez un PDF sans quitter Nextcloud, et sans qu'aucun tiers ne le reçoive.

Dans Fichiers : menu d'un PDF → **Caviarder**. Le document est lu depuis votre instance, traité **dans votre navigateur**, et le fichier caviardé est enregistré à côté de l'original, dans votre instance. Aucun service externe, aucun serveur supplémentaire à installer.

**Nextcloud 33, 34 et 35** — les trois versions que Nextcloud maintient aujourd'hui. Installée et essayée sur chacune.

*English version below.*

---

## Ce que fait l'outil

- **Détection automatique** des IBAN (longueur du pays et clé de contrôle vérifiées), adresses courriel, numéros de téléphone, NIR, et de mentions sensibles (« confidentiel », « secret »…). Les deux familles — données personnelles, mentions sensibles — se décochent pour voir ce que chacune sélectionne.
- **Termes ajoutés à la main**, pour ce qui ne se devine pas : un nom propre, un numéro de dossier.
- **Aperçu avant tout traitement** : ce qui est encadré de rouge sera noirci, le reste restera lisible.
- **Caviardage réel** : chaque page est reconstruite en image. Dans le fichier produit, le texte d'origine n'existe plus — pas de calque noir posé sur un texte intact. Aucune métadonnée, aucune date de traitement.
- **L'original n'est jamais remplacé.** Le fichier caviardé s'appelle `<nom>-redacted.pdf`, et une version caviardée antérieure n'est jamais écrasée.
- **Vérification après écriture** : l'application relit le fichier qu'elle vient d'enregistrer, et le retire s'il ne correspond pas exactement à ce qu'elle a produit.
- Dialogue **en français et en anglais**, selon la langue de l'utilisateur dans Nextcloud.

## Ce qu'il ne fait pas — et le dit

L'outil affiche ses limites avant toute action :

- il cherche du **texte exact** ; il ne lit pas les scans ni les images (pas d'OCR) — une page sans texte est signalée, et ses zones se tracent à la main ;
- il applique des règles, **il ne juge pas** de ce qui doit disparaître ;
- chaque numéro est à vérifier dans l'aperçu ;
- **la relecture humaine est obligatoire** : le bouton Caviarder reste bloqué tant que la personne n'a pas coché la case de relecture.

## Ce qui sort de votre instance

**Aucune donnée n'est envoyée à un serveur de l'éditeur, et aucun service tiers ne reçoit le document.** Le fichier circule entre votre instance Nextcloud et votre navigateur, et nulle part ailleurs.

Ce n'est pas à croire sur parole. Depuis la racine de votre Nextcloud :

```bash
npx @origguard-web/local-guard@2 --target apps/toolocal_redact/js
```

L'outil inspecte le code réellement installé et liste chaque mécanisme capable d'envoyer une requête. `local-guard.json` déclare une seule exception, avec son motif : l'enregistrement WebDAV vers votre propre instance. Un appel vers toute autre origine fait échouer la vérification — y compris dans l'intégration continue de ce dépôt.

## Installation

Depuis l'app store Nextcloud, ou à la main :

```bash
cd /var/www/nextcloud/apps
curl -L -O https://github.com/origguard/toolocal-redact/releases/download/v0.3.0/toolocal_redact-0.3.0.tar.gz
tar -xzf toolocal_redact-0.3.0.tar.gz && rm toolocal_redact-0.3.0.tar.gz
occ app:enable toolocal_redact
```

Empreinte SHA-256 de l'archive : `f1d760cb3be14ca2bc88a1bcc5b14b8ca268ae4f12faecb6c7ebe0e53918aa5a`. L'archive est signée avec le certificat `toolocal_redact` délivré par Nextcloud.

## Pour les organisations

Une **édition entreprise** existe en plus de cette application : à la marque de l'organisation, avec le **traitement par lot** (caviarder tout un dossier avec les mêmes règles, bilan avant traitement, rapport par fichier) et un contrat de maintenance qui suit chaque nouvelle version de Nextcloud. Cette application-ci reste gratuite, complète et sans verrou.

## Licence et contributions

**AGPL-3.0** — texte intégral dans [`COPYING`](COPYING). Moteur de rendu : pdf.js (Apache-2.0) ; écriture PDF : pdf-lib (MIT).

Merci à Jos Poortvliet pour sa contribution (enregistrement de l'action sur `@nextcloud/files` v4).

Historique détaillé des versions : [`CHANGELOG.md`](CHANGELOG.md).

---

## English

**Redact PDFs inside Nextcloud, with no third party receiving them.** In Files, open a PDF's menu → **Redact**. The document is processed in your browser and the redacted copy is saved next to the original, in your instance. Works on **Nextcloud 33, 34 and 35**, the versions Nextcloud currently maintains.

- Automatic detection of IBANs (country length and check digits verified), e-mail addresses, phone numbers and sensitive markers; your own terms for what cannot be guessed.
- Preview before processing; pages are rebuilt as images, so the original text no longer exists in the output. No metadata, no processing date.
- The original is never replaced, and the app re-reads the saved file to confirm it is exactly what was produced.
- Stated limits: exact-text search, no OCR, rules rather than judgement, every number to be checked in the preview, and the Redact button stays locked until the person confirms their review.

No user data is sent to a server of the publisher, and no third-party service receives the document. Check it yourself from your Nextcloud root:

```bash
npx @origguard-web/local-guard@2 --target apps/toolocal_redact/js
```

Licence AGPL-3.0. An enterprise edition (organisation branding, batch processing, maintenance contract) is offered separately; this app stays free and unlocked.
