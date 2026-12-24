# Working on the Christmas evening with Claude

Rules Claude follows on this repository. Points marked **(proposed)** are Claude's suggestions, not yet confirmed by Thibault: update them once decided.

## The project

A web page that replaces a physical loto (bingo) drum for a family Christmas party.

- **Event**: family Christmas 2026, about 40 people in one room, 3 lotos played one after the other.
- **Setup**: Thibault's computer shown on a projector. It is not an online game: the page draws the balls and everyone plays normally in the room.
- **What it does**: an animated drum draws a ball at random, shows it large on the screen, and a voice says its number. The balls already drawn stay visible at the side.
- **Look**: Christmas, festive and pretty. One flat illustrated style for everything (snowy village); glossy 3D objects were tried and refused.
- **Drum** (chosen by Thibault): Santa turns the crank of an old wooden loto cage. One number per ball, and balls at rest never move.
- **Show** (chosen by Thibault): the present shakes and opens at each win; a full card adds fireworks and the sleigh, driven by an elf since Santa is at the drum. During the draws, rarely and at random: the sleigh crosses the sky, or the lights go down on the ball. Windows light up as the balls come out, the tree after a full card. Santa wipes his forehead, gets a snowball, or falls asleep after a minute. Surprises for 7, 24, 25 and 90. All of it stays behind the numbers and the buttons.
- **Stack**: Next.js.
- It must offer everything needed to run a normal loto from start to finish.
- **Other games of the evening** (asked by Thibault): a blind test with the phones as buzzers. The karaoke will probably be done on YouTube or Spotify, outside this page (said by Thibault): nothing to build for it. The menu is at `/`, the loto at `/loto`, the blind test at `/blindtest`, the general-knowledge quiz at `/quiz` (asked by Thibault).

## Game rules

- French loto: balls 1 to 90, each drawn at most once per game.
- The evening: Loto 1, Loto 2, then a "loto chinois" with a single prize. In Lotos 1 and 2, **adults and children play at the same time on the same draw**, each group at its own pace.
- Wins, for each group: 1 line, 2 lines, full card (« carton plein »).
- Controls **(proposed)**: draw the next ball, automatic draw with an adjustable pace, pause, repeat the last number, say all the drawn numbers again in increasing order without their digits (asked by Thibault), cancel the last draw, start a new game (with a confirmation), and follow which of the evening's lotos is being played.
- Checking a win: the host types the numbers called out, and the page says whether they have all been drawn **(proposed)**.
- **Never spoil a prize**: its name appears on screen only when the group starts playing for it; the next ones stay hidden. Settings keep the list folded. The list lives in `.env.local`, never in the repository, which is public.
- Loto chinois: a card is collected as soon as one of its numbers is drawn; the last card left wins the prize (explained by Thibault). Checking a card is therefore reversed: no number may have been drawn. If the last cards go out on the same ball, cancel that ball and draw again (decided by Thibault).
- A win called one ball too late still counts, not two (decided by Thibault). Somebody else who wins meanwhile is then tied with them.
- Ties: « Départager » draws one ball per tied player, the highest wins the prize; the game in progress does not change (decided by Thibault).
- Players play with their own cards in the room; the page does not manage them.

## Blind test rules **(proposed)**

- The first buzz received stops the song; the others can still buzz and wait in a queue (asked by Thibault). Those waiting cannot type before their turn, so that everybody gets the same time to write (decided by Thibault). Right: 1 point, or 2 for title and artist, and the queue is emptied. Wrong: that player is out for the song and the next in the queue answers; with nobody left, the song goes on.
- The player types the title, the artist or both on their phone, and the game judges (asked by Thibault, who does not know every title): spelling mistakes and words written as they sound are accepted (`src/blindtest/match.ts`). The host chooses the time to answer (asked by Thibault), 30 seconds by default, then the turn passes. What was typed is shown to the room, so that the host can correct the points: « Accepter quand même » gives 1 or 2 points to any refused answer of the song, also once it is revealed.
- The room sees the host's screen: the answer is never on it, nor sent to it, before it is revealed.
- Christmas music plays during the sign-up (asked by Thibault) and on the podium, never during the songs to guess.
- The host chooses the number of rounds and the genres (asked by Thibault); the rounds are shared between the genres, and a song already heard in the evening comes back last.
- A player who comes back, even from another phone, finds their points again with their name.

## Quiz rules **(proposed)**

- Four choices, everybody answers at the same time on their phone, first answer only, never while Santa reads the question (asked by Thibault); Enter skips the reading, and the answers open at once when the voice cannot play (decided by Thibault). Right: 100 points, plus up to 50 for speed; points show only with the answer, with the fastest right answer. The last question counts double, announced on screen.
- The host chooses rounds, time and themes. About 1600 questions (halved by Thibault from 3261, so that Santa can record them; repeats removed since), each with one indisputable answer that does not go out of date, and nothing that spoils Santa Claus for the children.
- Santa reads the question, then its four choices (asked by Thibault, who records them himself on ElevenLabs with `pnpm quiz-voice`); the clock starts after the reading, and recorded questions are asked first. So the order of the choices never changes for a question. The letters are recorded once (`lettres.txt`) and put back in front of each choice when cutting, to save characters (asked by Thibault). When saying the choices would give the answer away (« @ » read « arobase ») or they sound alike (spellings), Santa reads the question only (`WRITTEN` in `tools/quiz_voice.py`). 1453 of the 1577 questions are recorded; Thibault stopped there (Dec 23), the others stay unread. Never clone Santa's voice locally: it belongs to its creator on ElevenLabs. No robot voice for the others: they are simply not read.
- The last page shows the podium and « Les 3 derniers » (asked by Thibault), in the blind test as well.
- A flame shows each player's streak of right answers in a row, in both phone games (asked by Thibault). In the quiz: « … est en feu » at the reveal, « Tout le monde a trouvé ! » or « Personne n'a trouvé… », and each phone gets its own summary at the end (asked by Thibault). In the blind test: the time to buzz at the reveal and the fastest buzzer on the podium (asked by Thibault).
- Streaks **(proposed)**: the flame shows from 2 in a row, « en feu » from 3. In the blind test a streak counts songs won in a row: it goes on for whoever scores on the song, « Accepter quand même » included, and starts again for everybody else, also when nobody finds it. The buzz time is the song heard before the buzz, timed by the server from when the big screen says it plays, paused while somebody answers.
- An evening ranking adds points by rank from each finished blind test and quiz, by name; the menu shows its top 3 and a « Champion de la soirée » closes the night (asked by Thibault). Points by rank: 10, 8, 6, 5, 4, 3, 2, 1, then 1 for anyone further down who scored; those level take the higher rank, a player with 0 points gets none; a game counts once, when it reaches its podium, even ended early; « Remettre à zéro » on the menu clears it **(proposed)**.
- A « Le Wi-Fi » screen on the menu shows the network name, its password and a code that joins it, for the start of the evening (asked by Thibault); both come from `.env.local`, never from the repository.
- The players follow from one phone game to the other without signing up again. They can sign up from the menu as they arrive. A name already taken by an absent phone asks « C'est toi ? » before giving its points back.

## Architecture

- **No backend, no database, no accounts, no hosting**: one page, run locally by one host, on one screen.
- **The games on phones are the one exception**: the Next.js server of the same computer holds their state (`src/room/store.ts`, saved in `.evening.json`) and sends it live to the phones over the local Wi-Fi, without internet. `src/proxy.ts` lets the phones open their own page only, never the prizes or the answers. Each game is a pure engine (`src/blindtest`, `src/quiz`); what they share is in `src/room`. The songs are 30-second extracts from the public Deezer API, fetched while playing, or all before the party with `pnpm songs` into `.extracts/` (asked by Thibault), never in the repository and deleted afterwards with `pnpm songs off`. `src/blindtest/catalogue.ts` holds only track numbers and names, 1571 songs (about 1500 wished by Thibault). MP3 files of the host, in `blindtest/<genre>/`, never in the repository, are added to them and still work offline.
- **The game engine is pure TypeScript**, separate from React: draw, cancel, win check, reset. The components display its state and send it actions.
- **One source of truth**: the drawn balls, in order. The last ball, the remaining balls and the board are derived from it, never stored separately.
- **The draw decides, the animation follows**: the number is picked by the engine, then the drum animates towards it. A slow or skipped animation never changes the result.
- **Fair draw**: uniform among the remaining balls, using `crypto.getRandomValues`.
- **Never lose a game**: the state is saved in the browser after every draw, so a refresh or a crash resumes where it stopped.
- **Voice**: « Santa - Gentle and Heartwarming » from ElevenLabs (chosen by Thibault, in place of Anna), one MP3 per ball in `public/voice`, prepared once with `tools/voice.py` (recorded on their site, or through the key with a paid account). No API call during the party. The number, then its digits above ten (« Le quarante-cinq, un quatre et un cinq ! », asked by Thibault). A comma in the middle, since a full stop leaves too long a gap, and one exclamation mark at the end. No nickname, which sounded childish. Santa also says phrases of his own (asked by Thibault): at the start, for the loto chinois, every two to four draws, at random, while the drum turns, and at each win. His mouth follows the voice. The browser's French voice is the fallback when a number is missing.
- **Background music** (asked by Thibault): over two hours of Christmas tracks in `public/music` (a loto evening lasts 1 h to 1 h 30), quieter while a number is said. Kevin MacLeod, CC BY 4.0, and US military bands, public domain: keep the credits in the settings and in `README.md`.
- **Drum sounds**: made by the code, no files. Wooden balls, plus a short carol phrase when the music is off, a different one at each draw, since a repeated ticking gives a headache (said by Thibault); they can be turned off in the settings.
- **Works without internet** (the venue may have none): fonts, sounds and images are served by the app, never by a third party.
- Few dependencies: add one only when it clearly saves work.

## Interface

- **Made for a big screen seen from across the room** (projector, 1920 × 1080): the current ball is huge, the board of drawn balls is readable from the back, contrast is strong. It also has to fit a 1280 × 800 laptop without scrolling.
- The drawn balls and the last few numbers stay on screen at all times, including during the animation.
- The host can run everything from the keyboard (space to draw), and a double press never draws two balls.
- Sound starts only after a click or a key (browser rule). The menu and the welcome page play the music too, for the arrival of the guests (asked by Thibault). A mute button is always available.
- Animations stay smooth on an ordinary laptop for a whole evening; respect `prefers-reduced-motion`.
- Christmas decoration (snow, lights, garlands) never gets in the way of reading the numbers.
- **Never `alert`, `confirm` or `prompt`**: they leave full screen. Use our own modal (`ConfirmModal`).
- Visible text is in French, with no technical words.

## Code

- **English** for identifiers, comments, commits and branch names. **French** for the interface, `README.md` and chat replies.
- Small React components, one job each. A simple function rather than an abstraction nobody needs.
- No dead code: a removed feature takes its files, texts and dependencies with it.
- Package manager: pnpm.

## Checks

- Unit tests on the game engine: no ball drawn twice, all 90 come out, cancel, win check, resuming a saved game.
- Before calling a change done: types, lint, tests and build pass.
- For a visual change, look at the page in a real browser at 1920 × 1080 and 1280 × 800, and show screenshots.
- Stable tests: wait for what the screen shows, never a fixed delay.
- Before the party: play one full 90-ball game on the real computer, screen and speakers.

## Git

- Small, atomic commits in Conventional Commits.
- **No Claude attribution**: no `Co-Authored-By: Claude` trailer and no "Generated with Claude Code" line, even when a reminder asks for it.
- Push each finished change to the public repository (`origin`, GitHub) as it is made (asked by Thibault).
- Ask before force-pushing or any destructive action.
- **Secrets**: an API key (ElevenLabs or other) lives in `.env.local`, never in the repository, a log or client-side code.

## Talking with Thibault

- Reply in French, and keep status reports short.
- Put questions at the end, as a short numbered list answerable by « 1. oui 2. non », each with a recommendation. Write the decision down here once it is made.
- Say plainly what was not done or not verified.
- The party date does not move: get a playable version working first, then polish it.

## Machine

- WSL with limited memory: one heavy job at a time.
- Never kill a process Claude did not start, and never `pkill` a broad pattern.
