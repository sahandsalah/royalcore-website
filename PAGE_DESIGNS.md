# ROYALCORE Website: Page Designs

Phase 4 document. Version 2, 29 December 2026. **Approved 29 December 2026.**

The designs are in one file that works like a website: `design/page-designs/royalcore-page-designs.html`. Download it and open it in a browser. It needs no internet. It is a design preview, not the website: it sends nothing, stores nothing and is not online.

## 1. What is designed

| Area | Pages | Languages |
|---|---|---|
| Website | Home, Services, Service page, Products, Product page, Industries, About us, Contact, Privacy, Page not found | English |
| Right to left | Home, Services, Products, Product page, Contact | Arabic and Sorani Kurdish |
| Hidden until there is real content | Projects, Project page with case study, Articles, Article page | English |
| Admin area | Log in, Dashboard, Inquiries, Edit a product | English |

- The service page is shown once, for ERP. The other six services use the same design.
- The other admin modules use the same two designs: a list (like Inquiries) and an editor (like Edit a product). They are in the admin menu but do not open in the preview.
- Pages without an Arabic or Kurdish design use the same mirrored layout. Their texts are written in Phase 8.

## 2. Design decisions

| Decision | Why |
|---|---|
| The dark scene is only on the homepage. In Arabic and Kurdish it is mirrored, with screens in that language | Text and devices never cover each other |
| The menu is clear over the dark scene and turns white when the visitor scrolls | It stays readable everywhere |
| The 7 services are a list, not 7 boxes | Easier to compare and quicker to read on a phone |
| All other pages start with a light teal area and a white sheet with round corners | One recognisable shape that matches the soft style |
| A round WhatsApp button stays in the lower corner. It is not on the contact page | WhatsApp is already at the top there, and the button would cover the form |
| Buttons such as "Request a demo" open the form with the right subject chosen | Less work for the visitor |
| The product is called "Test Product" and uses the example screens from the homepage scene. The pharmacy product is not shown anywhere (owner, 29 December 2026) | The design can be judged with pictures, and nobody mistakes it for a real product |
| The product page shows four ways to pay, without any price | No price is approved |
| The admin dashboard shows what is still missing: example texts and translations | The owner sees what to finish before launch |

## 3. Example content

Dashed amber labels mark example content. Dashed boxes mark missing pictures. These are examples until the owner approves or replaces them:

- Reasons to choose ROYALCORE, and the four work steps
- Mission, vision and values
- WhatsApp number and business email
- The test product: its name, texts, screens and "under development" status
- Prices, projects and articles
- Everything in the admin area
- The privacy text

The service, product, industry and question texts are not labelled one by one. They are drafts too and are reviewed in Phase 8. A Kurdish and an Arabic reader should check the translations.

## 4. UX review

### Tested in a browser

| Check | Result |
|---|---|
| All 24 designs at 6 widths from 360 to 1920 pixels | Nothing is cut off or wider than the screen |
| All links between pages | Every link opens a page |
| Phone menu | Opens, closes with the Escape key, returns to the menu button |
| Pictures on the product page | Open larger, close with the Escape key |
| Language change | Stays on the same page and changes the direction |
| Contact form | Explains each missing answer, accepts Arabic digits, confirms at the end |
| Text on the dark scene, 12 widths, 3 languages | Contrast is 4.5 or better everywhere |
| Links in menus and lists | At least 40 pixels high |

### Found and corrected during the review

- On very wide screens the headline touched the laptop. The text now starts further out.
- On small computers the WhatsApp button crossed the laptop screen. The two buttons are now stacked there.
- The WhatsApp button covered a field in the contact form. It is removed from that page.
- The language choice was hidden inside the phone menu. It is now in the top bar.
- Latin letters in Arabic and Kurdish text used the wrong font.

### Not tested yet

- Real phones, Safari and Firefox. Only Chromium was used.
- Screen readers. This belongs to Phase 9, on the real website.
- Real visitors.

### Known limits

- The test product must be replaced by a real product, or hidden, before launch.
- The Figma design has not been seen. The designs follow the brief and the approved Phase 3 rules.

## 5. Needed from the owner

1. Approval or changes.
2. The real product to show at launch, if there is one.
3. The real content in section 3, by Phase 8.
