# Gym Quest

A separate app (own Netlify site) for gym-style maths quizzes. Students make **one locked profile**
(name, stream G1/G2/G3, level Sec 1-4), design a character, travel their stream's continent, and
challenge a **student expert** in each gym. Answer all 10 questions right to earn the gym badge.

## What is in here

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/app.js` | Sign-up, character builder, My profile (badges, coins, class code) and the leaderboard. Once a student has a character it opens the 3D World, which is the game |
| `js/avatar.js` | Character art: 2 sexes x 3 outfits (all white; PE shirt with long pants; PE shirt with black shorts), 16 hairstyles, 10 accessories each, skin and hair colours (all drawn in code, glossy cartoon style with dark outlines to match the trailer) |
| `assets/` | Art made with Higgsfield (see *Look and art* below): `trailer.mp4` (8 s loop, no sound), `key-art.jpg`, `world.jpg`, `hero.jpg`, `cast.jpg` |
| `js/world-data.js` | Generated: 3 continents > towns (topics) > gyms (sub topics) |
| `js/banks.js` | Generated: the fixed 20-question bank for every gym that has one |
| `js/backend.js`, `js/config.js` | Leaderboard client. Set `ENDPOINT` in `config.js` |
| `js/classlink.js` | Sends every finished quiz to the main app's class server (see *Class dashboards* below) |
| `js/coin-core.js`, `js/gqcoins.js` | Coins (see *Coins* below). `coin-core.js` is an identical copy of the main app's file |
| `apps-script/Code.gs` | Google Apps Script backend (leaderboard and one-profile registry) |
| `tools/build-world.cjs` | Rebuilds `world-data.js` from the main app's `app-catalog.js` |
| `tools/build-banks.cjs` | Rebuilds `banks.js` from the question generators (`tools/g2/`, `tools/g3/`, `tools/g3-extra.cjs`) |
| `tools/check-banks.cjs`, `tools/show-bank.cjs` | Check every maths segment renders in KaTeX; print a bank (with options) to proof-read |
| `tools/build-site.cjs` | Netlify build: copies only the app files into `dist/` |

## Rules implemented

* **Profile**: name + stream + level, confirmed once and never editable. With the leaderboard connected the
  server also refuses a name that is already registered ("one profile per student").
* **World**: the game is the 3D World (`world3d.html`, below). The old 2D walk-around map, town list and 2D quiz were removed on 17 Dec 2026.
* **Character**: boy or girl, 3 outfits (full school uniform, half school uniform, PE uniform); only the head/face is
  customised (10 hairstyles, 10 accessories per sex, plus skin tone and hair colour).
* **Gym**: a student expert asks 10 questions drawn at random from the gym's bank of 20. All 10 right = badge.
* **Coins**: every finished quiz can earn coins (next section); the coins are spent on chickens in the main Math Reinforcement app.
* **Question formats**:
  * **G3 (Express)**: every bank is 20 typed-answer questions (numeric keypad, no multiple choice), 14 plain + 6 word
    problems. A quiz draws 3 word problems + 7 plain questions from the 20.
  * **G2 (Normal Academic)**: every bank has 5 word problems and follows the school level: Sec 1 = 20 multiple choice,
    Sec 2 = 10 multiple choice + 10 typed, Sec 3/4 = 20 typed. A quiz always draws 3 word problems.
  * **G1 (Normal Technical)**: same formats as G2 (Sec 1 = 20 multiple choice, Sec 2 = 10 multiple choice + 10 typed, Sec 3/4 = 20
    typed), with 5 word problems per bank and smaller numbers. Eight G1 gyms were written first in `tools/build-banks.cjs`; the rest
    are in `tools/g1/`.

## Deploying

1. **Netlify**: New site from the `mathquestdamai` repo (the app is at the repo root, so leave *Base directory* empty). `netlify.toml` does the rest. If you deploy from the main project instead, set *Base directory* to `gym-quest`.
2. **Leaderboard** (optional until ready): create a Google Sheet > Extensions > Apps Script > paste `apps-script/Code.gs`,
   change `KEY`, then Deploy > Web app (Execute as *Me*, access *Anyone*). Put the `/exec` URL and the same key into
   `js/config.js`. Until then the app works fully, but the leaderboard only uses this device.
3. **Coins link** (optional): set `MAIN_APP_URL` in `js/config.js` to the main app's address so the coin button can open it. Without it students copy and paste the code.
4. **Link from the main app**: the main app's sidebars already have a *Gym Quest* link (`ui-system.js` sets `window.MR_GYM_QUEST_URL`, `index-shell.js` reads it). It points at `https://mathquestdamai.netlify.app/`: change that one constant if the Netlify site gets a different address.

## Class dashboards (badges, scores, missed questions)

A student can add a **class code** (the same code they use in the main app) when they make their profile, or later under *My profile > My class*. With a code, `js/classlink.js` sends every finished quiz to the main app's class server (`teacher-dashboard.gs`, URL and key in `js/config.js` as `CLASS_ENDPOINT` / `CLASS_KEY`, the same values the main app uses): gym, score out of 10, whether the badge was earned, and for each wrong answer the question, the right answer and what the student gave. Results that cannot be sent wait in a small outbox on the device and are retried. Adding a code later also sends everything the student has already done.

* **Student**: the main app's *My Progress* page has a *Gym Quest* card (badges collection, every quiz score), looked up by the student's name and class code.
* **Teacher**: the teacher dashboard has a *Gym Quest* panel with a scores heat map (students x gyms, best score, completion rate, average) and a most-missed-questions list that can be filtered by town or student.
* **Completion rate** = badges earned / gyms open to the student (their stream, towns up to their level).
* **Setup**: paste the latest `teacher-dashboard.gs` into the class server's Apps Script and redeploy it as a *new version* (it adds the `GQRes` and `GQQ` tabs, created automatically). Until then the panel says the server needs updating. Use the same name as in the main app so a student appears as one row.

## Coins

A gym quiz is one coin *part* (rules in `docs/coins.md` at the repo root, code in `js/coin-core.js`):

* **10 coins** the first time a gym is answered 10 out of 10, once per gym.
* **2 coins** for another perfect score in a gym that has already paid (once a day for each gym).
* **4 coins** when a score beats the gym's stored best (at most 3 times per gym).

The header shows the coins earned here; the results screen shows what the quiz paid; *My profile > My coins* shows the total, the recent coins and a **coin code**. Chickens are bought in the main app (30 coins each), so the student opens the main app's *Home > Chicken collection, coins and how to earn them* and pastes the code (or, with `MAIN_APP_URL` set in `js/config.js`, uses the *Take my coins to Math Reinforcement* button). The main app keeps the highest total it has seen, so a code never counts twice.

Badges won before coins existed each paid their 10 coins once, the first time Gym Quest opened after this change. Coins are saved on the device (`gq.coins.v1`). Every quiz result sent to the class server also carries `coins` (paid by that quiz) and `coinTotal`; the server ignores them for now.

## Look and art

The look comes from a trailer made with Higgsfield: glossy 3D-cartoon, navy-and-gold school uniforms, sky islands, glowing maths symbols.

| Asset | Made with | Used for |
|---|---|---|
| `key-art.jpg` (key art, `gpt_image_2_5`) and `trailer.mp4` (8 s, `kling3_0` image-to-video from the key art) | Higgsfield | Welcome screen background (the video plays muted on a loop; the still shows for reduced motion) |
| `world.jpg` (floating-islands world) | Higgsfield | Page backdrop, continent banners, expert portrait backgrounds |
| `cast.jpg` (eight student experts) | Higgsfield | "Meet the student experts" card; the character art in `avatar.js` follows this style |
| `hero.jpg` | Higgsfield | Backdrop behind the character builder preview |

Everything in `assets/` is about 1.7 MB. `tools/build-site.cjs` copies `assets/` into `dist/`.
The medals are drawn in code by `badgeSVG()` in `js/app.js` (a gem colour and one of eight maths emblems per gym, in the style of the trailer's badge art).
Students who prefer reduced motion get no video, no drifting symbols and no confetti.

## Adding questions

Questions are generated by code so every answer is computed, not typed in by hand. G1 generators live in
`tools/build-banks.cjs` and `tools/g1/` (`sec1`, `sec2`, `sec34`, same template style as G2); the **G2 generators are in `tools/g2/`** (`sec1a-d`, `sec2a-c`, `sec3a-c`, `sec4a-b`; a template returns
`N(question, answer, worked, {wr, f})`, which becomes a typed blank or four options with plausible wrong answers, or `mcq(...)`
for a multiple-choice-only question); the **G3 generators are in `tools/g3/`** (`sec1a/b/c`, `sec2a/b`, `sec3a/b/c`, `sec4`, plus
`parts/`), one `{id, plain: [...], word: [...]}` entry per gym. Each template is `r => blank(question, answer, worked)`
and is used once per bank. Then run:

```
node gym-quest/tools/build-banks.cjs      # rebuild js/banks.js (refuses bad banks, warns about recurring decimals)
node gym-quest/tools/check-banks.cjs      # every maths segment must render in KaTeX
node gym-quest/tools/show-bank.cjs G3.2   # print banks (questions and answers) to proof-read
```

The G3 build refuses a bank unless it has 20 unique typed questions with at least 5 word problems, finite answers of at most
4 decimal places that can be typed on the keypad. Gyms without a bank show *Coming soon*.
To rename or split gyms, edit `OVERRIDES` in `tools/build-world.cjs` and run it. Bank ids (`G1.1.numbers.1`) must keep matching.

## Known limits

* **Every gym has a bank**: 42 G1 gyms, 87 G2 gyms and 62 G3 gyms (3 820 questions).
* G1 questions follow the 31 G1 chapters of the TLG Normal Technical books in the Shinglee folder; the G1 gyms were written from the chapter
  titles and the usual Normal Technical scope, and were not checked against the G1 worksheets chapter by chapter.
* G2 questions follow the 39 G2 chapters in the Shinglee folder (the SLWS worksheets, which have extractable text and answer keys);
  G3 banks were compared with the 42 G3 chapter worksheets and `tools/g3-extra.cjs` adds the question types they had missed in
  9 gyms (limits of accuracy, frequency tables, quadrants, experimental probability, frequency density, segments, set counting,
  order of a matrix). Every question is original and generated; none is copied from a textbook.
* G3 questions cover the chapters and sub-topics of the Shing Lee Express (G3) Sec 1-4 books, as original generated
  questions in the style of Singapore practice exercises. The scans are image-only (no text layer), so individual exercise
  questions were not transcribed from them; only the chapter structure and a sample of the exercise styles were used.
* Each G3 bank is built from distinct question templates with random numbers fixed at build time, so the 20 questions
  in a bank are always the same until `build-banks.cjs` is re-run.
* Anyone who clears their browser data on the same device can make a new profile unless the leaderboard backend is connected.
* The "one profile" check is by name only, so two students with the same name need to add their class to it.

## 3D World: `world3d.html` (the default world)

A walk-around 3D version of Gym Quest that runs in the browser (three.js r170, vendored in `vendor/three/`, no build step). It shares storage with the sign-up page (`index.html`), which sends students here once they have a character; the 🏠 button goes back to My profile (`index.html#me`).

* **World**: a central Hub island with bridges to four level islands (Sec 1 north, Sec 2 east, Sec 3 south, Sec 4 west). Each topic is a town plaza and each sub topic a gym pavilion with its student expert. Every level island is open to every student.
* **Gyms**: walk up to an expert and press **E**. Same 10-question rules, badges, coins and class dashboard results as before (`via: '3d'` is added to the result).
* **3D manipulatives** on the Hub, each with its own challenges that give stars: Volume Builder (cuboids from unit cubes), Pythagoras Garden (squares on the sides), Angle Spinner (protractor table), Algebra Balance (solve ax + b = c by doing the same to both sides), Solid Shapes Lab (faces, vertices, edges and Euler's formula), Bearings Compass (turn an arrow clockwise from North, including back bearings), 3D Problems Lab (a see-through cuboid: base diagonal, space diagonal and its angle with the base, answers to 3 s.f. or 1 d.p. with working), Solids Explorer (cylinder, cone, sphere and hemisphere: volume and surface area in terms of π, with build-this-shape targets). These are built in code, not from models, so the shapes and lengths are exact. Four stand round the plaza; the other four stand on an outer ring, away from the bridges and the Tool Library.
* **Players**: other students in the same room appear in the world. Press **F** near one to challenge them to a duel. The challenger picks one topic, 2 to 10 topics, or a random mix of topics both players have reached; both get the same 10 questions shared across those topics, start together and see live progress bars. Most right wins; on a tie (for example both 10/10) the faster player wins. On the results screen every question shows your answer and the answer key, with a **Flag a wrong answer** button: flags are kept on the device (gq.w3d.qflags) and, for students with a class code, sent to the teacher dashboard (gqqflag, GQQFlags sheet, "Gym Quest question flags" card; needs teacher-dashboard.gs redeployed).
* **No free-text chat.** Chat was taken out on 17 Dec 2026 (the last version with a filtered, teacher-flagged chat is in git history at b40eb4c). Players talk only with the fixed emotes, and any chat message sent to the relay is ignored.
* **Maths tools from the main app** (`js/w3d/tools.js`, pages in `manips/`): all 38 manipulatives. Each town has up to three tool kiosks for its chapter (matched by keywords on the town and gym names); the 🧰 Maths Tool Library on the Hub (and in the warp menu) lists all of them. A tool opens full screen in a frame; each new "Correct!" in it gives a ⭐ (up to 10 each time it is opened). `manips/` is a copy: after changing a tool in the main app, run `node tools/sync-manips.cjs` from `gym-quest/`. The copies hide the links back to the main app's menu (`manips/gq-embed.js`). Practice in them is not sent to the main app's teacher sheet, because Gym Quest has no main-app name and class code.
* **Home island** (`js/w3d/home.js`): press **B**, the 🏡 button or walk through the portal on the Hub. Every student starts with a free hut, path and garden. On their island **B** (or 🔨) opens build mode: 28 things in four groups (houses, garden, maths sculptures, pets that wander), each with a coin price, a colour and a turn (**R**). Things can be moved for free or taken away for their coins back (starter gifts give none). At most 80 things. Saved on the device (`gq.home.v1`). Press **V** next to another player to visit their island; they send their layout over the relay, and changes show live. Press **V** with no one near to see **classmates' saved islands** (cloud save, `js/w3d/cloudisles.js`): in a class room each save also goes to the Cloudflare relay, so classmates can visit an island while its owner is offline. A device keeps a random id and key (`gq.home.cloud.v1`); the relay stores only a hash of the key, so only that device can change its island. Up to 60 islands a class, 80 things each; islands not saved for 180 days are dropped. Public rooms and guests are never saved. Until the relay with `Isles` is deployed, cloud save quietly stays off. Everyone's island is drawn in the same spot, so only players on the island you are looking at are shown.
* **Coins wallet** (`js/gqcoins.js`, `gq.wallet.v1`): coins to spend = earned − spent on the island − sent to Math Reinforcement. Making a coin code (My profile > My coins > Send) sends everything not yet spent, so a coin cannot buy a house and a chicken.
* **Guests**: without a Gym Quest profile the page offers a guest mode; guest progress is kept apart (`gq.w3d.guestprog`) and sends nothing to the class server or leaderboard.

| Path | What it is |
|---|---|
| `world3d.html`, `css/world3d.css` | The page and its look (same navy outlines, gold and Baloo 2 as the 2D app) |
| `js/w3d/main.js` | World building, player and camera, gyms, HUD and map, multiplayer and duels |
| `js/w3d/kit.js` | Toon materials, ink outlines, text sprites, 3D characters built from the 2D avatar settings |
| `js/w3d/manips.js` | The eight manipulative stations |
| `js/w3d/cloudisles.js` | Cloud save of home islands through the relay (`/isle`, `/isles`) |
| `js/w3d/tools.js`, `manips/`, `tools/sync-manips.cjs` | The main app's maths tools: where they stand, the copied pages, the copy script |
| `js/w3d/home.js` | The home island: catalogue of buildable things, grid, placing, pets |
| `js/w3d/home-extra.js` | 100 more island things made with Tripo (generated from `tools/home-items.json` by `node tools/gen-extra.cjs`) |
| `js/w3d/wear.js`, `js/w3d/wear-extra.js` | Things to wear: the wardrobe catalogue (generated from `tools/wear-items.json`), saving, and fitting each item to both characters |
| `js/w3d/quiz.js` | The question panel (gyms and duels) |
| `js/w3d/decor.js` | Ground details: grass tufts, flowers, mushrooms, rocks, bushes and dirt paths (instanced) |
| `js/w3d/animals.js` | Wildlife: dogs chasing in pairs, lazing cats, grazing cows, hopping bunnies, pecking chicks, foxes, and bird flocks |
| `js/w3d/islands.js` | Floating-island look: craggy rock undersides, waterfalls, cloud sea, bobbing islets, armillary landmark, airships, rope bridges |
| `js/w3d/sound.js` | All sound, made with WebAudio (no files): wind gusts, waterfalls, animal calls and the hummed tune while you skip; 🔊 button mutes |
| `js/w3d/net.js` | Multiplayer link: WebSocket relay, or BroadcastChannel between tabs for testing |
| `tools/world-relay.cjs` | The relay server (Node, no dependencies, stores nothing) |
| `tools/relay-worker/` | The live relay on Cloudflare: the WebSocket `Room` plus the `Isles` store for cloud-saved islands. Deploy from your own terminal: `$env:NODE_OPTIONS='--use-system-ca'; npx wrangler deploy` |
| `tools/serve.cjs` | Local static server for testing: `node tools/serve.cjs` then open `http://localhost:8140/world3d.html` |

**Multiplayer setup.** Without a server the page runs in *Local test mode*: tabs on one device see each other. For a class, run `node tools/world-relay.cjs` on any Node host and set `WORLD_SERVER` in `js/config.js` to its `wss://` address (or add `?server=wss://...` to the URL). Students meet in a room named after their class code; `?room=` overrides it.

Controls: WASD or arrows to skip along (your character hums as they go), Shift to sprint, Space to jump, drag to turn the camera, scroll to zoom, M for the map, E to interact, F to duel, B for your island, C for the wardrobe. Tablets get a stick and buttons.

### 3D models (`assets/models/`)

Ten GLB models made with Higgsfield on 16 Dec 2026: a concept picture in the trailer style (`gpt_image_2_5`), then image-to-3D (Tripo H3.1 for the props, Meshy with an auto-rig and the Casual_Walk clip for the two students). Textures were shrunk with `node tools/shrink-glb.cjs <max px> in.glb out.glb` (1024 px for big props and students, 512 px for small ones); 3.6 MB in all.

| File | Used for |
|---|---|
| `pavilion.glb` | every gym building |
| `pi-statue.glb` | the Hub centrepiece |
| `island-rock.glb` | the rocky underside of every island |
| `pedestal.glb` | the eight manipulative stations |
| `tree-round.glb`, `tree-pine.glb` | trees |
| `signpost.glb` | town signposts |
| `bridge.glb` | bridge segments |
| `student-boy.glb`, `student-girl.glb` | the players (rigged, walk cycle) |
| `tool-kiosk.glb` | the maths tool stands in every town (turned to face the town centre) |
| `tool-library.glb` | the 🧰 Maths Tool Library building on the Hub |
| `house-hut.glb`, `house-cottage.glb`, `house-tower.glb`, `house-castle.glb` | home-island houses (colours 1–5 tint the model) |
| `pet-cat.glb`, `pet-dog.glb`, `pet-bunny.glb`, `pet-chick.glb` | home-island pets (`PET_YAW` in `home.js` turns each to face where it walks) |
| `home-villa.glb`, `home-bush.glb`, `home-fence.glb`, `home-flowers.glb`, `home-lamp.glb`, `home-bench.glb`, `home-fountain.glb`, `home-pond.glb` | the villa and garden items (stone path and wood deck stay code-built flat tiles) |
| `pet-fox.glb` | the fox pet (Tripo Studio, 16 Dec 2026; turned −90° by `PET_YAW`) |
| `sculpt-pyramid.glb`, `sculpt-sphere.glb`, `sculpt-icosa.glb`, `sculpt-cubes.glb`, `sculpt-dice.glb` | home-island maths sculptures (`sculpt()` in `home.js` fits each in its cell; colours 1–5 tint the pyramid, sphere and icosahedron) |

The `home-*` models were made on 16 Dec 2026 in Tripo Studio itself (Tripo MCP, HD v3.1 text-to-model with 2K texture, about 25 Tripo credits each, face limit 1,000–5,000) and exported as GLB with 512 px textures (1024 px for the villa). Tripo Studio exports use meshopt compression and quantized vertices, so `assets.js` sets the meshopt decoder and converts vertices to floats; `shrink-glb.cjs` must not be run on them (pick the size with the export's `texture_size` instead). 1.0 MB in all. The `sculpt-*` models were made the same way (face limit 6,000, 512 px textures; 0.65 MB in all).

**Loading:** the houses, pets and garden models (`HOME_PROPS` in `assets.js`) are not loaded at start. They load in the background 4 s after the world opens (`loadHomeAssets()`), or straight away when a player goes to an island first; the island is redrawn when they arrive. Start-up loads 12 models (about 4.4 MB).

The Higgsfield ten were made on 16 Dec 2026 with Tripo text-to-3D (`tripo_3d`, through the Higgsfield connector, 5 credits each, face limit 2,000–5,000, no PBR), textures shrunk to 1024 px (library, cottage, castle) or 512 px (the rest); 1.6 MB in all. Each still falls back to its code-built shape if the file does not load.

**100 more island things (17 Dec 2026).** `h2-*.glb` plus `pet-owl`, `pet-turtle`, `pet-penguin` and `pet-panda`: 25 each of Houses, Garden and Play, 21 Maths and 4 pets, made in Tripo Studio the same way (HD v3.1, 25 credits each, 512 px textures; 15.7 MB in all, the largest 213 KB). The list, prompts, prices, sizes and fit live in `tools/home-items.json`; `node tools/gen-extra.cjs` writes `js/w3d/home-extra.js` from it. These models load only when an island uses one (`loadProp()` in `assets.js`): the island shows a light crate until the model arrives, then redraws. Tripo models face +x, so the new pets are turned −90° in `PET_YAW`.

**Wardrobe (17 Dec 2026).** 100 things to wear (`w-*.glb`, 12 MB, loaded only when someone wears one): 35 for the head, 15 for the face, 25 for the back and 25 to hold. All are school-friendly: hats, glasses, backpacks, capes, wings, instruments, school and play things; no weapons and nothing revealing. Press C or 👕: picking an item tries it on, buying keeps it. Prices are 10–80 coins from the same wallet as the island (`GQCoins.spend`); the cap, party hat, round glasses, backpack and pencil are free starters, and guests can wear only those. Saved on the device in `gq.w3d.wear.v1` (`{own, on}`) and sent to other players as up to four ids (`wr` in the state message; `cleanWorn` drops anything unknown). `wear.js` fits each item from its own shape (which way a brim or a pack faces, its width) to the code-built avatar (anchors on the head, right arm and body in `kit.js`) and to the 3D student (the Head, Spine02 and RightHand bones, measured in the rest pose in `modelCharacter`); `FIT` in `wear.js` holds per-item size and position fixes. Prompts and prices are in `tools/wear-items.json`.

**Making more with Tripo:** `node tools/rec.cjs home|wear name=task …` records submitted tasks; task→model ids go in `tools/task-models.txt`; `node tools/toexp.cjs wear` lists models still to export. Generation and export share Tripo's 10 concurrent slots.

`js/w3d/assets.js` loads them; props are drawn as instanced meshes so 191 gyms still cost one draw call. If a model fails to load, the world falls back to the shapes in `kit.js`. Players can switch between the 3D student and their own Gym Quest avatar with the 👤 button; gym experts stay code-built so each of the 191 keeps its own look.
