# ROYALCORE Website: Design System

Phase 3 document. Version 1, 29 December 2026. **Waiting for approval.**

Colors, fonts and logo rules are in `BRAND_GUIDELINES.md`. This document says how the parts are built. Full page layouts are designed in Phase 4.

## 1. The main idea

The "c" and "o" in the logo form a switch. The website uses that shape for one purpose: **buttons are fully round, and nothing else is.** Visitors learn quickly what they can press. Everything around the buttons is quiet: white space, thin lines, no shadows and no gradients.

## 2. Text sizes

| Use | Computer | Phone | Line height, English | Line height, Arabic and Kurdish |
|---|---|---|---|---|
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
| Cards and pictures | 8 px |
| Form fields | 6 px |
| Status labels | 4 px |

## 5. Components

### Buttons

| State | Look |
|---|---|
| Main | Teal, white text |
| Second | White, teal border and text |
| Hovered or pressed | Main: dark teal. Second: light teal background |
| Chosen by keyboard | 3 px teal ring with a 3 px gap |
| Not available | Light grey background, grey text |
| Sending | Same size, text changes to "Sending", cannot be pressed twice |

At least 52 px high. On phones, main buttons fill the width. One main button per area. The text says what happens: "Request a demo", not "Submit".

### Text links

Teal, semi-bold, underlined. No arrows.

### Menu

White, with a thin line below. The current page is teal with a line under it. It stays at the top while scrolling. On phones it opens over the full screen and closes with the close button or the Escape key.

### Cards

Thin border, no shadow. A product card has picture, status, name, one sentence and a link. A service card has name, one sentence and a link. Use a card only for something that opens a page. Other lists are plain text with dividing lines.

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

### Highlight area

Light teal, used at most once on a page for the final call to action.

### Admin area

It uses the same colors, fonts and form parts, with tighter spacing and tables. It is designed in Phase 4.

## 6. Right to left

- In Arabic and Kurdish the whole layout is mirrored: menu, text, cards and form fields.
- Icons that show a direction are mirrored. The logo, screenshots, phone numbers and code are not.
- English words inside Arabic or Kurdish text keep their own direction.
- Space is defined as "start" and "end", not "left" and "right", so one design serves all languages.

## 7. Movement

- Movement only answers an action: a button changes color, the menu opens, an answer unfolds.
- Between 150 and 250 milliseconds.
- Text and pictures do not fly in while scrolling.
- With the visitor's "reduce motion" setting, changes happen at once.

## 8. Accessibility rules

- Contrast is at least 4.5 : 1 for text and 3 : 1 for form borders and icons.
- Everything works with a keyboard, and the keyboard position is always visible.
- Things to press are at least 44 by 44 px.
- Pages still work at 200% zoom.

These are design rules. Compliance is tested in Phase 9.

## 9. Not known yet

The Figma design has not been seen. If it arrives, it is compared with this document and any changes are proposed for approval.
