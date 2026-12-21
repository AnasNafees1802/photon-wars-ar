# Photon Wars AR

**Created by [Anas Nafees](https://www.linkedin.com/in/anas-nafees/)** ([LinkedIn](https://www.linkedin.com/in/anas-nafees/) | [GitHub](https://github.com/AnasNafees1802))

Real-room laser tag you play in your phone browser. No install. Up to 8 players in one room, real walls that block shots.

**Play:** https://anasnafees1802.github.io/photon-wars-ar/ (open it on an Android phone in Chrome)

> Photon Wars AR is an independent open-source project, inspired by games like Light Wars AR. It is not affiliated with or endorsed by them.

## What it does

- **Real AR in the browser.** Uses WebXR to draw the game over your camera view.
- **Depth-based realism.** Uses the phone's depth sensor (ARCore depth) so real walls hide the other player, shots stop at real surfaces, and bullet marks land at the true distance.
- **Up to 8 players, no server.** Host a room, share the 4-letter code, friends join. The host's phone relays messages between players (WebRTC). Damage is checked on the victim's phone, so a shot behind a wall does not count. Each player has a name, color, score and kill feed entry.
- **Grenades.** A frag grenade and a flashbang. They bounce off real walls, and a wall between you and the blast protects you. Blasts hurt the thrower too.
- **Six weapons** with gloved hands: SMG, pistol, PDW, rifle, pump shotgun, sniper with a scope. Tap to fire, hold on automatic guns.
- **Light and fast.** About 4 MB, no build step needed to play.

## How to play

1. Everyone types a name. One player taps **PLAY WITH A FRIEND**, then **HOST A ROOM**.
2. Everyone else enters the 4-letter code and taps **JOIN** (up to 8 players).
3. All players tap **START AR** and allow camera access.
4. Stand together at the same spot facing the same wall and everyone taps **ALIGN NOW**. The match starts when all are ready.
5. Walk apart and play. Hide behind real walls and peek out to shoot.

No second phone? Use **PRACTICE ALONE (SIMULATED FRIEND)** in the friend menu.

## Requirements

- Android phone with Chrome and Google Play Services for AR (ARCore). A phone with a depth sensor gives the best result.
- HTTPS (the live link above already has it).
- Other browsers fall back to a camera and gyro mode without wall hiding.

## Run it yourself

```bash
node serve.js          # serves the folder on http://localhost:8766
sh build.sh            # rebuilds dist/game.js from game.js (needs Node)
```

WebXR needs HTTPS on a phone, so use a tunnel or GitHub Pages for phone tests.

## How it works

| Part | How |
|---|---|
| Rendering | three.js, a small viewmodel scene for the weapon |
| Depth | WebXR depth sensing (cpu-optimized). A per-frame depth grid feeds ray casts, a wall occlusion mesh and bullet marks |
| Multiplayer | PeerJS data channels in a star (host relays). If a direct link fails, players connect through a free public MQTT relay instead, shooter reports a hit, victim validates (distance, walls, invulnerability) |
| Weapons | Modelled with Sculta scripts in `assets/src`, exported to GLB |

## Credits

- Created by **Anas Nafees**: [LinkedIn](https://www.linkedin.com/in/anas-nafees/) | [GitHub @AnasNafees1802](https://github.com/AnasNafees1802).
- [three.js](https://threejs.org) (MIT).
- [PeerJS](https://peerjs.com) (MIT) and [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT).
- Weapon models built with [Sculta](https://github.com/wrong-nebula/sculta) (GPL-3.0-or-later), a headless 3D modeling engine for AI agents. The model scripts are in `assets/src`.
- Built with the help of Claude (Anthropic).
- Inspired by Light Wars AR.

## License

MIT, see [LICENSE](LICENSE).
