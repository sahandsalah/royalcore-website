# Homepage scene

The dark opening picture of the homepage, approved with Phase 3 on 29 December 2026. The screens show an example system with no real data.

| File | What it is |
|---|---|
| `en-`, `ar-`, `ckb-` `wide.png` | Computer picture, one per language |
| `en-`, `ar-`, `ckb-` `tall.png` | Phone and tablet picture, one per language |
| `laptop-*.png`, `phone-*.png` | The example screens placed on the devices |
| `scene.py` | Creates the scene with Blender's free Python package (`bpy` 5.3.1) |

In Arabic and Kurdish the devices stand on the left, because the text starts on the right.

To make a picture again:

```
python scene.py dark wide 1600 843 36 en-wide.png en
```

The order is: style, `wide` or `tall`, width, height, quality, output file, language (`en`, `ar`, `ckb`). Use a full path for the output file.
