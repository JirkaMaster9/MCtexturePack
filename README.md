# MCtexturePack

**[PvP pack builder](https://jirkamaster9.github.io/MCtexturePack/)**: pick the PvP parts you want and download them as one resource pack for Minecraft 1.21.11. Works in vanilla and with Sodium.

- `docs/` is the website (plain HTML, CSS and JavaScript, no build step). `parts.js` lists the parts, `builder.js` combines them.
- `docs/data/` is made by `tools/build_parts.py` from the Edge PvP, Edge GUI and Edge Menu packs and the 1.21.11 client jar.
- `docs/preview.js` is the 3D preview. It uses [three.js](https://threejs.org) (MIT, in `docs/lib/`) and the vanilla sprites that `tools/build_preview.py` collects.
- `tools/extra.py` makes the hotbars, buttons, item skins, seasons, paintings, sounds and other small parts.
- `tools/decor.py` and `tools/glsl/` make the Cosmetic and HvH parts: skies, title screens, moving effects, dark interface.
- `tools/build_icons.py` draws the small tile pictures and `tools/shots.cjs` takes the big ones in `docs/pics/` from the 3D preview. Run both again after adding or reordering parts.
- `tools/stamp.mjs` runs last: it gives the files a new version, so browsers do not mix old and new ones.
- The HvH parts are hacking and will get you banned where that is not allowed.
- `tools/check.mjs` builds every part and setup and checks all model, texture and shader references.
- `assets/` is the original texture pack of this repository. Its dark interface is made by `tools/decor.py`.
