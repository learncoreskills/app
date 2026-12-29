---
title: "Sauvegarde chiffrée sur votre compte GitHub"
summary: "Une façon facultative de garder une copie chiffrée de la progression de vos enfants dans votre propre compte GitHub, et de la restaurer sur un nouvel appareil. Ce qu'il faut et ce qu'il faut garder en lieu sûr."
lang: fr
slug: encrypted-backup
category: family
order: 7
---
## À quoi ça sert

L'espace parent comporte une page Sauvegarde. Elle chiffre dans votre navigateur tous les profils et résultats de vos enfants, puis dépose le texte chiffré dans un gist privé de votre propre compte GitHub. Nous ne le recevons jamais. C'est facultatif : rien n'est envoyé tant que vous n'appuyez pas sur le bouton.

## Créer un jeton

Il vous faut un compte GitHub gratuit. Dans GitHub, ouvrez Settings, puis Developer settings, puis Personal access tokens, puis Tokens (classic), et générez un nouveau jeton classique.

- Cochez **uniquement** la portée `gist`. Rien d'autre n'est nécessaire.
- Choisissez une courte durée de validité, par exemple 30 jours. Vous pouvez créer un nouveau jeton à chaque sauvegarde.
- Copiez le jeton une seule fois et collez-le dans la page Sauvegarde. Le site ne le garde qu'en mémoire : il est oublié à la fermeture de la page.

## Choisir une phrase secrète

La phrase secrète chiffre vos données. Choisissez-en une longue dont vous vous souviendrez. **Si vous la perdez, la sauvegarde est irrécupérable**, pour vous comme pour nous. Notez-la en lieu sûr.

## Sauvegarder

Saisissez le jeton et la phrase secrète deux fois, puis appuyez sur le bouton de sauvegarde. Une nouvelle sauvegarde met à jour le même gist.

Sachez que GitHub conserve les anciennes révisions d'un gist. Une ancienne révision reste chiffrée avec la phrase secrète utilisée à ce moment-là : changer de phrase secrète ne protège donc pas à nouveau les anciennes copies. Vous pouvez supprimer le gist de votre compte GitHub si vous voulez l'effacer.

## Restaurer sur un nouvel appareil

Ouvrez la page Sauvegarde sur le nouvel appareil, collez un jeton avec la portée `gist`, saisissez votre phrase secrète et appuyez sur restaurer. Les profils et résultats de vos enfants reviennent. Si un profil existe déjà, le site demande quoi faire avant de rien modifier.

## Ce qui est protégé, ou non

Le contenu (surnoms, résultats) est illisible sans la phrase secrète. GitHub peut toutefois voir qu'un gist existe, quand il a changé et sa taille approximative.

**Related:** [Sauvegarder et transférer la progression](/fr/docs/saving-and-moving-progress) · [La vie privée à la maison](/fr/docs/privacy-at-home)
