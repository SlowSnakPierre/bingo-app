# Le loto de Noël

Un boulier animé à projeter pour le loto familial : il tire les boules de 1 à 90, les annonce et garde le tableau des boules sorties.

## Le jour J

```bash
pnpm party
```

Puis ouvrir http://localhost:3000 dans Chrome ou Edge, cliquer sur « Mettre la musique » pour accueillir les invités, puis sur « Commencer », et passer en plein écran. Aucune connexion internet n'est nécessaire. La partie est enregistrée à chaque boule : si la page se ferme, elle reprend où elle en était (avec le même navigateur).

| Touche | Action |
| --- | --- |
| Espace | Tirer une boule, ou arrêter le tirage automatique |
| A | Démarrer ou arrêter le tirage automatique |
| R | Répéter le dernier numéro |
| T | Répéter tous les numéros sortis, dans l'ordre croissant (encore T pour arrêter) |
| V | Vérifier un carton |
| D | Départager des gagnants ex aequo : une boule chacun, la plus grande gagne |
| M | Couper ou remettre tout le son |
| N | Couper ou remettre la musique |
| F | Plein écran (avec Chrome ou Edge, rester appuyé sur Échap pour en sortir) |

Le menu « Corriger » annule une boule ou un gain, ou recommence le loto. Les lots et la vitesse du tirage automatique se changent dans « Réglages ».

La liste des lots n'est pas dans le dépôt, pour ne rien dévoiler aux invités. On peut la préparer dans `.env.local` : `NEXT_PUBLIC_PRIZES='{"loto1.adults.line":"Un lot"}'`.

## Les voix (ElevenLabs)

La voix est « Santa - Gentle and Heartwarming ». Les 90 annonces et les phrases du Père Noël sont des fichiers MP3 dans `public/voice` : la clé ne sert qu'à les télécharger, jamais pendant le jeu.

Avec un compte gratuit, les voix du catalogue ne marchent que sur le site :

1. `pnpm voice text` écrit quatre textes (les numéros, puis les phrases du Père Noël) dans `.voice/`.
2. Sur le site, choisir la voix et le modèle **Eleven v4** (il comprend les consignes entre crochets : ton et pauses), coller chaque texte et télécharger le MP3.
3. `pnpm voice split 1 enregistrement-1.mp3`, puis de même pour 2, 3 et 4 : une annonce manquante est signalée.

Avec un compte payant, mettre la clé dans `.env.local` (`ELEVENLABS_API_KEY=...`), puis :

1. `pnpm voice list` affiche les voix françaises.
2. `pnpm voice try ID` essaie une voix sur quatre numéros.
3. `pnpm voice fetch ID` télécharge les 90 numéros et les met dans le jeu.

Les phrases se changent dans `tools/voice.py`.

## Les musiques

Plus de deux heures de musique de Noël dans `public/music`, dans un ordre différent à chaque fois. Le volume se règle dans « Réglages » et baisse tout seul pendant les annonces. Les fichiers ont été compressés et mis au même volume.

- Kevin MacLeod (incompetech.com), licence [Creative Commons BY 4.0](https://creativecommons.org/licenses/by/4.0/) : Jingle Bells (deux versions), We Wish You a Merry Christmas, Wish Background, Deck the Halls A et B, Oh Christmas Tree, Up on a Housetop, Nouvelle Noel, Dance of the Sugar Plum Fairies, Silent Night, Oh Holy Night, Angels We Have Heard on High, Adeste Fideles Waltz, Oh Little Town of Bethlehem, It Came Upon a Midnight Clear, Crinoline Dreams, Teddy Bear Waltz, Court of the Queen, In Your Arms, Canon in D for Two Harps.
- Orchestres de la Navy, des Marines, de l'Air Force et de l'Army (États-Unis), domaine public, pris sur archive.org : les fichiers dont le nom commence par `navy`, `marine`, `air-force` et `army`.

## Développement

`pnpm dev` pour travailler avec la page en direct ; `pnpm typecheck`, `pnpm lint` et `pnpm test` pour vérifier.
