# Loadout

[![The Loadout entrance: four panels, one for each world, with the line "Skills worth equipping."](brand/readme/entrance.jpg)](https://loadout.shreerajnarwade.com)

Loadout is a hand-picked library of agent skills: small instruction files that teach an AI agent how to do one job well. You equip up to six, see what the kit costs in tokens, and copy one command that installs it in Claude Code.

**Visit it: [loadout.shreerajnarwade.com](https://loadout.shreerajnarwade.com)**

## Four worlds

The same library is built four times, and you pick the one you like on your first visit. Every skill has its own piece in each world, so `tdd` is a pressed paper seal in one and a black magnet in another.

![The library in all four worlds](brand/readme/worlds.jpg)

| World | A skill is | Your kit is |
| --- | --- | --- |
| Blind Emboss | a seal pressed into white paper | a bar at the bottom of the page |
| Porcelain | an unglazed sculpture on a turning ramp | a small table beside it |
| Herbarium | a white flower on moving water | a glass dish floating in the pond |
| Equilibrium | a weight on a thread | a beam that tips with what you hang on it |

## Where the numbers come from

Installs, stars and security checks come from each skill's public page on [skills.sh](https://www.skills.sh). A job in this repository reads them every morning, checks that the site still builds, and publishes it ([`daily.yml`](.github/workflows/daily.yml)). If a page can't be read or a number looks wrong, the last good one stays. A skill that skills.sh doesn't list says "Not listed".

Token counts are estimates, measured with an open tokenizer from each skill's own files.

## Suggest a skill

[Open an issue](https://github.com/shreeraj301/loadout/issues/new) with a link to the skill and a line on why you use it. I pick them by hand, so not everything makes it in. If you made one of the skills and something here is wrong, tell me the same way and I'll fix it.

## Run it yourself

You need Node 24.

```sh
npm ci
npm run build     # writes the finished site to out/
npm run preview   # serves it on http://localhost:4420
npm test
```

It is a static site: Next.js and React, plain CSS, and three.js for the Porcelain and Herbarium scenes. There is no server and no account. Your kit and your world are saved in your own browser.

| Folder | What is in it |
| --- | --- |
| `app/`, `src/site/` | the pages, and each world's own layouts in `src/site/worlds/` |
| `data/` | which skills are listed, the text for each, and the daily numbers |
| `art/` | each skill's seal mark and porcelain shape, and which images belong to it |
| `core/` | the catalogue: about 190 skills with the evidence behind each record |
| `ops/` | the build steps, the daily job and the tools that check spacing and alignment |

Adding a skill means adding files: its record, its text and its four pieces of art. The build stops and names anything that is missing.

## Credits

Designed by [Shreeraj Narwade](https://shreerajnarwade.com) and built with AI agents, Claude and ChatGPT. Each skill belongs to its maker and keeps its own licence, which its page shows. The typefaces are under the SIL Open Font License ([`public/licences.txt`](public/licences.txt)).
