# MCtexturePack

**[PvP pack builder](https://jirkamaster9.github.io/MCtexturePack/)**: pick the PvP parts you want and download them as one resource pack for Minecraft 1.21.11. Works in vanilla and with Sodium.

- `docs/` is the website (plain HTML, CSS and JavaScript, no build step). `parts.js` lists the parts, `builder.js` combines them.
- `docs/data/` is made by `tools/build_parts.py` from the Edge PvP, Edge GUI and Edge Menu packs and the 1.21.11 client jar.
- `docs/preview.js` is the 3D preview. It uses [three.js](https://threejs.org) (MIT, in `docs/lib/`) and the vanilla sprites that `tools/build_preview.py` collects.
- `tools/build_icons.py` draws the picture of every part. Run it again after adding or reordering parts.
- `tools/check.mjs` builds every part and setup and checks all model, texture and shader references.
- `assets/` is the original texture pack of this repository.
