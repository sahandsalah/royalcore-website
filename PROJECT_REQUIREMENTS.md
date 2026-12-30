# ROYALCORE Website: Requirements

Phase 1 document. Version 1, 29 December 2026. **Approved 29 December 2026.**

This document says what the website must do and why. How it looks is decided in Phases 3 and 4. The technology is decided in Phase 5.

Marks used here:

- **Brief**: comes from the approved brief.
- **Owner**: answered by the owner on 29 December 2026.
- **Proposal**: suggested in this document. It becomes a requirement when Phase 1 is approved.

## 1. Business requirements

### 1.1 The company (Brief)

ROYALCORE is an IT and digital solutions company. It provides technology services, custom software and ready-made software products to businesses of different sizes and industries in the Middle East.

Tagline: **Strong core. Fast forward.**

### 1.2 What the website must achieve

| # | Goal (Brief) | How we will know it works (Proposal) |
|---|---|---|
| B1 | Look like an established international technology company | The owner approves the designs in Phase 4 |
| B2 | Bring in business clients | Inquiries arrive and none are lost |
| B3 | Present the services professionally | Each of the 7 services has a complete page |
| B4 | Show completed and ongoing projects | Each published project is real and approved for showing |
| B5 | Sell or rent software products | A visitor can see the price model and ask for the product |
| B6 | Get inquiries and demo requests | Every important page leads to a demo request, WhatsApp or email |
| B7 | Prepare for customer accounts later | Phase 5 documents how to add them without starting again |

No target numbers are set, because there are no earlier visitor or sales numbers to compare with.

### 1.3 Target customers (Proposal)

| Visitor | What they want to know | What we want them to do |
|---|---|---|
| Owner of a small or medium business | Can this solve my problem, and what does it cost? | WhatsApp or request a demo |
| Manager in a larger company | Can this company deliver my project? | Request a quotation |
| Pharmacy owner or manager | What does the pharmacy system do? | Request a demo |
| IT manager | Is the work done properly? | Read a service or project page, then make contact |

### 1.4 What the company sells

**Services (Brief).** Paid by quotation, agreed directly with the client.

1. Custom software development
2. Website and web application development
3. Mobile application development
4. ERP and business management systems
5. IT consulting
6. Database development and management
7. Data analytics

**Products.** Ready-made software.

| Way to pay | Source |
|---|---|
| Monthly subscription | Brief |
| Annual subscription | Brief |
| Contact us for a price | Brief |
| One payment | Owner |

- Prices can be in US dollars, Iraqi dinars or both (Owner).
- Nothing is paid on the website. The customer sends a request and ROYALCORE handles it by hand (Brief).
- No price is shown until the owner approves it (Brief).

**First product: Pharmacy Inventory & PoS.** Status: **under development** (Owner). Its screens show stock levels, expiry dates, suppliers and purchases, products and prices, dinar and dollar exchange rates, and user permissions.

## 2. Functional requirements

### 2.1 Public website

| # | The website must | Source |
|---|---|---|
| F1 | Have these pages: home, services, products, projects, case studies, industries, about, insights, contact | Brief |
| F2 | Have a detail page for each service, product, project, case study and article | Brief; service pages are "when appropriate", and all 7 are proposed |
| F3 | Show each product's status: ready to use or under development | Brief |
| F4 | Show each product's price options, or "Contact us" when no approved price exists | Brief |
| F5 | Offer "Ask to be told when it is ready" or a demo request for products under development, never "Buy" | Proposal |
| F6 | Show each project's status: completed or under development | Brief |
| F7 | Hide a homepage section or menu item that has no real content yet | Proposal |
| F8 | Let visitors find articles by category and tag | Brief |
| F9 | Have a privacy page, because the forms collect personal details | Proposal |
| F10 | Show a clear "page not found" page in each language | Proposal |

### 2.2 Contact and inquiries

| # | The website must | Source |
|---|---|---|
| F11 | Offer WhatsApp and business email on every page | Brief |
| F12 | Have one contact form for a general question, a product demo, a service quotation or a product request | Brief; one shared form is proposed |
| F13 | Ask only for what is needed: name, phone or email, company (optional), subject, message | Proposal |
| F14 | Save every inquiry in the admin area, with a status: new, in progress, closed | Brief; statuses are proposed |
| F15 | Send the owner an email when an inquiry arrives | Proposal |
| F16 | Tell the visitor clearly that the message was sent, or what went wrong | Brief |
| F17 | Block spam without making real visitors solve puzzles, where possible | Proposal |

### 2.3 Languages

| # | The website must | Source |
|---|---|---|
| F18 | Support English (default), Arabic and Sorani Kurdish | Brief |
| F19 | Read right to left in Arabic and Kurdish, and left to right in English | Brief |
| F20 | Keep the visitor on the same page when the language changes | Proposal |
| F21 | Have its own web address and search text for each language | Brief |
| F22 | Publish each language separately, after a person has checked it | Brief; publishing separately is proposed |
| F23 | Say so and offer the English page when a translation is missing, instead of mixing languages | Proposal |

### 2.4 Admin area

| # | The administrator must be able to | Source |
|---|---|---|
| F24 | Log in securely and reset a forgotten password | Brief; password reset is proposed |
| F25 | Edit the homepage, services, products, prices, projects, case studies, industries, articles and questions (FAQ) | Brief |
| F26 | Save a draft, preview it, publish it and take it down | Brief |
| F27 | Write each text in three languages and see which translations are missing | Brief; the missing list is proposed |
| F28 | Upload pictures, which are made smaller automatically | Brief |
| F29 | Change the menu, footer, WhatsApp number, email and search text | Brief |
| F30 | Read, search and filter inquiries | Brief |
| F31 | See a record of important changes | Brief |
| F32 | Mark content as a placeholder and see a list of all placeholders | Brief; the list is proposed |
| F33 | Use the main tasks from a phone | Proposal |

**Users.** At the start there is one account: the owner (Owner). The brief also asks for permissions, so two roles are proposed: **Administrator** (everything) and **Editor** (content only, no users or settings). The Editor role stays unused until the owner adds someone.

### 2.5 Not in the first release

- Online payment
- Customer registration, login and accounts
- Subscriptions, invoices and support tickets
- Dark mode
- Comments on articles, live chat and newsletters (Proposal: the brief does not ask for them)

## 3. Non-functional requirements

The brief asks for these qualities. The exact targets are proposals.

| # | Quality | Target |
|---|---|---|
| N1 | Speed | Main content visible within 2.5 seconds in a simulated mid-range phone test; Lighthouse performance score of 90 or more |
| N2 | Screens | Works from 360 px wide phones to large desktop screens, with no sideways scrolling |
| N3 | Browsers | Latest two versions of Chrome, Safari, Edge and Firefox |
| N4 | Accessibility | Built and tested against WCAG 2.2 level AA. No claim of compliance without the tests |
| N5 | Search engines | Titles, descriptions, sitemap and language links on every public page |
| N6 | Security | Safe login, limited login attempts, checked forms and uploads, encrypted connection, no secrets in GitHub |
| N7 | Privacy | Collect little, say why, and let the administrator delete an inquiry |
| N8 | Backups | Daily copy of content and inquiries, with one tested restore before launch |
| N9 | Maintenance | Clear code, documented setup, automatic checks before changes go live |
| N10 | Movement | Small and useful only; respects the visitor's "reduce motion" setting |
| N11 | Cost | Free services first. Any cost is shown and approved before it is used |

## 4. Rules for content

1. Nothing is invented: no clients, results, reviews, certificates, history or prices.
2. Placeholder text is marked in the admin area and never published on the live website by accident. The website is checked for placeholders before launch.
3. Industries are described as areas ROYALCORE can serve, not as existing customers.
4. The logo is used exactly as supplied. The name-only version is proposed for the menu, because the version with the tagline must be at least 320 px wide.
5. Screenshots must not show real customer or private data.

## 5. Assumptions

These are treated as true unless the owner corrects them.

| # | Assumption |
|---|---|
| A1 | The earlier one-page website, its game and its 3D effects are no longer wanted |
| A2 | All 7 services can be offered today |
| A3 | The owner answers inquiries personally |
| A4 | Texts are first written in English, then translated and checked |
| A5 | There is no fixed launch date |
| A6 | Free hosting is preferred at the start |

## 6. Open questions and missing information

None of these stops Phase 2.

| # | Needed from the owner | Needed by |
|---|---|---|
| Q1 | Figma design as screenshots or PDF | Phase 3 |
| Q2 | Which projects may be shown, with a few facts and pictures of each | Phase 4 |
| Q3 | Permission to use the pharmacy screenshots | Phase 4 |
| Q4 | Other products planned for the catalog, if any | Phase 4 |
| Q5 | About us: mission, vision, values and company facts. **Answered 30 December 2026 except the vision and company facts** | Phase 8 |
| Q6 | WhatsApp number and business email. **Answered 30 December 2026 except the email** | Phase 8 |
| Q7 | Approved prices, or a decision to show "Contact us" | Phase 8 |
| Q8 | Who checks the Arabic and Kurdish texts | Phase 8 |
| Q9 | Who writes articles, and whether any are ready for launch | Phase 8 |
| Q10 | Web address (domain): owned already, or to be chosen. **Answered 30 December 2026: `royalcore.ltd`** | Phase 10 |
