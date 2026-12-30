# ROYALCORE Website: Design System

Phase 3 document. Version 4, 29 December 2026. **Approved 29 December 2026.**

Colors, fonts and logo rules are in `BRAND_GUIDELINES.md`. This document says how the parts are built. Full page layouts are designed in Phase 4.

## 1. The main idea

The style is **quiet luxury with soft shapes**. The "c" and "o" in the logo form a switch, and the website repeats its round shape:

- **Buttons** are fully round, like the switch.
- **Cards** have large soft corners.
- **The homepage** opens on one dark, realistic scene. Everything below it is light.
- **Other pages** open on light teal, then a white area with rounded top corners follows.
- White cards sit on light teal, and light teal cards sit on white.

Cards and buttons have no shadows and no gradients. Light and shadow belong only to the homepage scene.

### The homepage scene

The dark top is the one exception to "light mode only", chosen by the owner on 29 December 2026.

- A laptop and a phone stand on dark stone, with soft window light on the wall and a teal glow from one side.
- The stone has the shape of the switch in the logo. The phone stands on its round, teal part.
- Both screens show an example of a smart system: sales, stock, orders and alerts.
- It is a realistic 3D picture made for ROYALCORE, not a stock photo.
- The headline, text and buttons are real text on the picture, never part of it, so they can be translated and changed.
- On phones, the text comes first and the scene is below it.
- In Arabic and Kurdish the text moves to the right, and the scene is made again with the devices on the left. The picture is never simply flipped, because that would mirror the words on the screens.
- It is used on the homepage only.

## 2. Text sizes

| Use | Computer | Phone | Line height, English | Line height, Arabic and Kurdish |
|---|---|---|---|---|
| Homepage title | 64 px | 43 px | 1.06 | 1.4 |
| Page title | 56 px | 34 px | 1.15 | 1.45 |
| Section title | 36 px | 28 px | 1.25 | 1.45 |
| Card title | 24 px | 21 px | 1.35 | 1.5 |
| Introduction | 20 px | 18 px | 1.6 | 1.8 |
| Normal text | 18 px | 17 px | 1.6 | 1.8 |
| Small text | 16 px | 16 px | 1.5 | 1.7 |

- Lines are at most about 70 characters long.
- No text is smaller than 16 px. No labels in capital letters.
- Letter spacing is never changed in Arabic or Kurdish, because it breaks the joined letters.

## 3. Space and layout

- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px.
- Space between page sections: 128 px on computers, 72 px on phones.
- Content is at most 1200 px wide.

| Screen | Columns | Side margin |
|---|---|---|
| Phone, 360 to 767 px | 4 | 20 px |
| Tablet, 768 to 1199 px | 8 | 40 px |
| Computer, 1200 px and wider | 12 | 64 px, then centered |

- Text starts at the reading side: left in English, right in Arabic and Kurdish. It is not centered.

## 4. Shape

| Part | Corner |
|---|---|
| Buttons | Fully round |
| White area under the page top | 48 px, on phones 32 px |
| Final call to action | 28 px |
| Cards and pictures | 24 px |
| Form fields | 14 px |
| Status labels | 4 px |

## 5. Components

### Buttons

| State | Look |
|---|---|
| Main | Bright teal, white text |
| Second | White, bright teal border, dark teal text |
| Hovered or pressed | Main: dark teal. Second: light teal background |
| Chosen by keyboard | 3 px dark teal ring with a 3 px gap |
| Not available | Pale grey background, grey text |
| Sending | Same size, text changes to "Sending", cannot be pressed twice |

At least 52 px high. On phones, main buttons fill the width. One main button per area. The text says what happens: "Request a demo", not "Submit".

On the dark homepage scene: the main button is mint with dark text, the second button is transparent with a white border and white text, and the keyboard ring is white.

### Text links

Dark teal, semi-bold, underlined. No arrows.

### Menu

On the homepage it lies on the dark scene, with the light logo and white words, and turns white with the color logo after the scene. On other pages it is light teal at the top. It stays at the top while scrolling and turns white over the white area. The current page is dark teal with a line under it. On phones it opens over the full screen and closes with the close button or the Escape key.

### Cards

White on light teal, or light teal on white. No border and no shadow. A product card has picture, status, name, one sentence and a link. A service card has name, one sentence and a link. Inside a card, lists use thin dividing lines.

### Status labels

Words on a pale background: "Ready to use" or "Under development". They cannot be pressed, so they are not round.

### Forms

- The label is always above the field. Text inside the field never replaces it.
- Fields are at least 54 px high.
- An error is shown under the field in words, with how to fix it, and is announced to screen readers.
- What the visitor typed is never lost after an error.
- Phone numbers and email addresses always read left to right.

### Questions and answers

A list with dividing lines. Pressing a question opens its answer below.

### Final call to action

Bright teal area with white text and a white button. Used once, at the end of a page.

### Admin area

It uses the same colors, fonts and form parts, with tighter spacing and tables. It is designed in Phase 4.

## 6. Right to left

- In Arabic and Kurdish the whole layout is mirrored: menu, text, cards and form fields.
- Icons that show a direction are mirrored. The logo, screenshots, phone numbers and code are not.
- English words inside Arabic or Kurdish text keep their own direction.
- Space is defined as "start" and "end", not "left" and "right", so one design serves all languages.

## 7. Movement

- The homepage scene is a still picture.
- Movement only answers an action: a button changes color, the menu opens, an answer unfolds.
- Those movements take between 150 and 250 milliseconds.
- Text and pictures do not fly in while scrolling.
- With the visitor's "reduce motion" setting, changes happen at once.

## 8. Accessibility rules

- Contrast is at least 4.5 : 1 for text and 3 : 1 for form borders and icons.
- Everything works with a keyboard, and the keyboard position is always visible.
- Things to press are at least 44 by 44 px.
- Pages still work at 200% zoom.

These are design rules. The test results are in `TESTING_REPORT.md`, section 4.

## 9. Not known yet

The Figma design has not been seen. If it arrives, it is compared with this document and any changes are proposed for approval.
