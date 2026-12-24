# La soirée de Noël

Les jeux d'une soirée en famille, à projeter sur grand écran :

- **Le loto** : un boulier animé tire les boules de 1 à 90, les annonce et garde le tableau des boules sorties.
- **Le blind test** : les téléphones des invités servent de buzzers.
- **Le quiz** : des questions de culture générale à quatre réponses, chacun répond sur son téléphone.

## Le jour J

```bash
pnpm party
```

Puis ouvrir http://localhost:3000 dans Chrome ou Edge et choisir un jeu. Seul le blind test a besoin d'Internet, sauf si ses chansons ont été préparées avec `pnpm songs`.

Les joueurs, leurs points et les chansons et questions déjà passées du blind test et du quiz sont gardés dans `.evening.json`, même si l'ordinateur redémarre. Après un essai avant la soirée, effacer ce fichier, sans quoi les noms de l'essai restent inscrits et ses chansons et questions passent en dernier. Le loto, lui, se remet à zéro avec « Nouvelle soirée » sur son accueil.

Le classement de la soirée additionne, par prénom, les points gagnés à chaque blind test et chaque quiz allé jusqu'au podium : 10 au premier, puis 8, 6, 5, 4, 3, 2 et 1 point, et encore 1 point à chaque joueur suivant qui a marqué ; les ex æquo prennent la meilleure place, et qui n'a rien marqué ne gagne rien. Le menu en montre les trois premiers, et « Voir le champion » ouvre le podium de fin de soirée. Après l'essai, « Remettre à zéro » sur le menu l'efface ; effacer `.evening.json`, le jeu arrêté (Ctrl+C), l'efface aussi avec tout le reste.

## Le loto

Cliquer sur « Mettre la musique » pour accueillir les invités, puis sur « Commencer », et passer en plein écran. La partie est enregistrée à chaque boule : si la page se ferme, elle reprend où elle en était (avec le même navigateur).

| Touche | Action |
| --- | --- |
| Entrée | Commencer ou reprendre la partie |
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

La liste des lots n'est pas dans le dépôt, pour ne rien dévoiler aux invités. On peut la préparer dans `.env.local` : `PRIZES='{"loto1.adults.line":"Un lot"}'` (l'ancien nom `NEXT_PUBLIC_PRIZES` marche aussi). Seul l'ordinateur les lit, jamais les téléphones.

## Le blind test

Pour que les invités rejoignent le Wi-Fi des jeux, mettre son nom et son mot de passe dans `.env.local` (`WIFI_NAME=...` et `WIFI_PASSWORD=...`) : le bouton « Le Wi-Fi » du menu (touche W) les affiche en grand, avec un code à scanner qui connecte le téléphone.

1. Une seule fois, si le jeu tourne dans WSL : `pnpm phones` laisse les téléphones entrer (Windows demande une autorisation). `pnpm phones off` referme l'accès. Si un téléphone n'ouvre pas la page, `pnpm phones check` dit ce qui bloque, sans rien changer.
2. L'ordinateur et les téléphones se mettent sur le même Wi-Fi ; chacun scanne le code affiché et entre son nom.
3. Choisir le nombre de manches et les genres, puis « Commencer ».

Les chansons sont des extraits de 30 secondes fournis par [Deezer](https://www.deezer.com), écoutés en direct : il faut Internet, même lent.

Pour s'en passer, lancer `pnpm songs` avant la soirée, avec une bonne connexion : tous les extraits sont mis sur l'ordinateur (0,5 Mo chacun), et l'écran d'inscription indique « sans Internet ». La commande peut être arrêtée et relancée, elle reprend où elle en était. Après la soirée, `pnpm songs off` les efface.

Le volume des chansons est égalisé automatiquement. La liste est dans `src/blindtest/catalogue.ts`. Pour ajouter les siennes, mettre des MP3 nommés « Artiste - Titre.mp3 » dans le dossier `blindtest` (à créer à la racine, jamais dans le dépôt) ; un sous-dossier devient un genre, par exemple `blindtest/Rock et pop`.

Le premier qui buzze coupe la musique et tape le titre, l'artiste ou les deux sur son téléphone, dans le temps choisi à l'inscription (30 secondes par défaut). Le jeu juge tout seul : les fautes et l'écriture à l'oreille sont acceptées, un nom de famille suffit, et les deux trouvés rapportent 2 points. Les autres peuvent buzzer pendant ce temps : ils entrent dans la file et, si la première réponse est fausse, c'est au suivant d'écrire, avec le même temps. Les réponses tapées s'affichent à l'écran : si le jeu en a refusé une à tort, « Accepter quand même » à côté d'elle donne 1 ou 2 points, même après la réponse dévoilée ; « Corriger ou retirer » change les autres points. Pour retirer un joueur, cliquer sur la croix à côté de son nom (pendant la partie, dans « Corriger ou retirer »). Les chansons déjà entendues ne reviennent que si le genre est épuisé. Les téléphones n'ont accès qu'au buzzer : ni aux lots, ni aux réponses.

| Touche | Action |
| --- | --- |
| Entrée | Commencer, ou rejouer depuis le podium |
| Espace | Chanson suivante |
| M | Couper ou remettre tout le son |
| N | Couper ou remettre la musique d'attente (inscription et podium) |
| F | Plein écran |

## Le quiz

Même principe que le blind test pour les téléphones (`pnpm phones`, puis le code à scanner) : les joueurs déjà inscrits dans un jeu passent à l'autre sans rien faire.

1. Choisir le nombre de manches, le temps pour répondre et les thèmes, puis « Commencer ».
2. La question et ses quatre réponses s'affichent, tout le monde répond en même temps. Seule la première réponse compte.
3. La bonne réponse apparaît quand tout le monde a répondu ou à la fin du temps : 100 points, et jusqu'à 50 de plus pour les rapides. La dernière question compte double, et l'écran l'annonce.

| Touche | Action |
| --- | --- |
| Entrée | Commencer, passer la lecture du Père Noël, ou rejouer depuis le podium |
| Espace | Montrer la réponse, puis question suivante |
| M | Couper ou remettre tout le son |
| N | Couper ou remettre la musique |
| F | Plein écran |

Les questions sont dans `src/quiz/questions.json` : question, bonne réponse, trois mauvaises, anecdote. Aucune connexion internet n'est nécessaire, et une question déjà posée ne revient que si le thème est épuisé.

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

### La voix des questions

Le Père Noël lit la question et ses quatre réponses quand elles ont été enregistrées ; le temps pour répondre démarre après la lecture. Le quiz pose d'abord les questions enregistrées, donc quelques textes suffisent.

1. `pnpm quiz-voice text` écrit les textes dans `.voice/questions/` : `lettres.txt`, à enregistrer une seule fois, puis environ 85 questions par texte, tous les thèmes mélangés, sans les lettres pour économiser des caractères (`pnpm quiz-voice text 9000` les raccourcit si le site les refuse). Les questions déjà enregistrées n'y sont plus, celles à refaire passent en premier.
2. Sur le site d'ElevenLabs, même voix et même modèle que pour le loto : coller un texte, générer, télécharger.
3. Mettre les enregistrements dans `.voice/questions/`, quel que soit leur nom, puis `pnpm quiz-voice split` : le programme les écoute, les reconnaît, les découpe, remet « A », « B », « C », « ou D » devant chaque réponse, et signale les questions à refaire. Les fichiers vont dans `public/questions`.

Avec un compte payant et la clé, `pnpm quiz-voice fetch ID 1 10` enregistre les textes 1 à 10 et les découpe. Après un ajout, relancer `pnpm party`.

## Les musiques

Plus de deux heures de musique de Noël dans `public/music`, dans un ordre différent à chaque fois. Le volume se règle dans « Réglages » et baisse tout seul pendant les annonces. Les fichiers ont été compressés et mis au même volume.

- Kevin MacLeod (incompetech.com), licence [Creative Commons BY 4.0](https://creativecommons.org/licenses/by/4.0/) : Jingle Bells (deux versions), We Wish You a Merry Christmas, Wish Background, Deck the Halls A et B, Oh Christmas Tree, Up on a Housetop, Nouvelle Noel, Dance of the Sugar Plum Fairies, Silent Night, Oh Holy Night, Angels We Have Heard on High, Adeste Fideles Waltz, Oh Little Town of Bethlehem, It Came Upon a Midnight Clear, Crinoline Dreams, Teddy Bear Waltz, Court of the Queen, In Your Arms, Canon in D for Two Harps.
- Orchestres de la Navy, des Marines, de l'Air Force et de l'Army (États-Unis), domaine public, pris sur archive.org : les fichiers dont le nom commence par `navy`, `marine`, `air-force` et `army`.

## Développement

`pnpm dev` pour travailler avec la page en direct ; `pnpm typecheck`, `pnpm lint` et `pnpm test` pour vérifier.
