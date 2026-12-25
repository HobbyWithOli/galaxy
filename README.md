# Galaxy map

A 3D Warhammer 40,000 campaign map: seeded planets, faction fleets, and a turn-based campaign with sealed orders.

Open `index.html` from any web server. There is no build step.

| File | What it does |
|---|---|
| `data.js` | Factions, world types, named systems, the seeded generator |
| `campaign.js` | Which systems are in play, what they are worth, warp routes, faction looks |
| `anomaly.js` | Anomalies: what they are, where they appear, what they pay and what goes wrong. The numbers are in one table at the top |
| `omens.js` | How each anomaly is drawn |
| `rules.js` | The campaign rules. No screen or network code |
| `play.js` | The campaign's screens |
| `net.js` | Saving: Firebase when served from GitHub Pages, otherwise this browser |
| `models.js`, `shaders.js` | Ships, hulks, buildings, planets |
| `map.js` | The 3D map |

Campaigns are saved in the same Firebase project as the Old World map, under `campaigns/galaxy-<code>/galaxy`, so the two never share a record.
Add `?nosync` to the address to play on one screen without saving online.

This is an unofficial fan project and is not affiliated with Games Workshop.

## Army lists

Unit names, points, detachments and enhancements for all 23 armies are in `armies.js`. Powered by [Wahapedia](https://wahapedia.ru), from its public data export. Rules text is not copied: each unit links to its Wahapedia page. To bring the points up to date:

```
python3 tools/wahapedia.py
```

Then commit the new `armies.js`.
