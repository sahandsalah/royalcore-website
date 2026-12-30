# ROYALCORE Website: Project Status

Updated: 30 December 2026

**Current phase:** Phase 10, Deployment Preparation and Launch
**Status:** Prepared as far as possible. Waiting for the domain, the GitHub secrets and permission to use the branch `main`
**Next phase:** None. The website goes public only after separate, written launch permission

## Phases

| Phase | Status |
|---|---|
| 0. Project initialization | Approved 29 December 2026 |
| 1. Business discovery and requirements | Approved 29 December 2026 |
| 2. Sitemap and website strategy | Approved 29 December 2026 |
| 3. Brand identity and design system | Approved 29 December 2026 |
| 4. UI/UX design and prototypes | Approved 29 December 2026 |
| 5. Technical architecture | Approved 29 December 2026 |
| 6. Development foundation | Approved 29 December 2026 |
| 7. CMS development | Approved 29 December 2026 |
| 8. Public website development | Approved 30 December 2026 |
| 9. Testing and quality assurance | Approved 30 December 2026 |
| 10. Deployment preparation and launch | In progress |

## Completed work

- Checked the GitHub project, the logo files and the Figma link (Phase 0).
- Added the 16 official logo files, unchanged, in `brand/logo/`.
- Wrote `PROJECT_REQUIREMENTS.md` (Phase 1).
- Wrote `PROJECT_SITEMAP.md` (Phase 2).
- Wrote `BRAND_GUIDELINES.md` and `DESIGN_SYSTEM.md` (Phase 3).
- Saved the homepage scene in `design/homepage-scene/`, in English, Arabic and Kurdish.
- Designed the pages and wrote `PAGE_DESIGNS.md` (Phase 4). The preview is in `design/page-designs/`.
- Compared five technology options, tried the recommended one outside the repository, and wrote `TECHNICAL_ARCHITECTURE.md` and `DATABASE.md` (Phase 5).
- Built the foundation (Phase 6): application, three languages, design parts, content types, database tables, sign-in, test lock, automatic checks, `README.md` and `docs/DEVELOPMENT.md`.
- Tested the foundation on the real Cloudflare account, as a locked test website. The results are in `TECHNICAL_ARCHITECTURE.md`, section 15.
- Removed all known security reports in the packages used (14 before, 0 now).
- Built the admin area (Phase 7) on EmDash. Our own parts: inquiries, contact details, price plans with approval, the list of placeholders and missing languages, and the activity record. Tested for the administrator, the editor and strangers.
- Built the public website (Phase 8): homepage, services, products, projects with case studies, insights, industries, about, contact, privacy, a page for missing translations, and error pages, in three languages. All texts and pictures come from the admin area. The contact form saves messages in the admin area. WhatsApp and email links appear as soon as the owner enters them.
- Put the finished pages on the locked test website. The owner's account was kept.
- Added the owner's texts of 30 December 2026: mission, five values, six reasons to choose ROYALCORE, and eight work steps with what the customer receives. The WhatsApp number is entered under Contact details, where the owner can change it.
- Tested the whole website and the admin area (Phase 9). 9 of 10 problems found are fixed. The results are in `TESTING_REPORT.md`.
- Prepared the launch (Phase 10): ready copies of pages, a lock on the live website until the launch, workflows for putting versions online and for nightly backups. A backup was brought back completely. See `DEPLOYMENT_GUIDE.md`.

## Approved decisions

| Decision | Date |
|---|---|
| The brief below replaces the earlier website plan: many pages, minimal corporate, light mode only, teal accent | 29 December 2026 |
| The brief stays in this file, under the project status | 29 December 2026 |
| Project documents are created only in the phase that needs them | 29 December 2026 |
| Only the logos and project documents are in the repository. The brand guide and product screenshots are not added without asking first | 29 December 2026 |
| Pharmacy Inventory & PoS is shown as under development | 29 December 2026 |
| Products can also be sold for one payment, besides monthly, annual and contact-based pricing. This adds to section 5.4 of the brief | 29 December 2026 |
| Prices can be in US dollars, Iraqi dinars or both | 29 December 2026 |
| The owner is the only administrator at the start | 29 December 2026 |
| Everything marked as a proposal in `PROJECT_REQUIREMENTS.md` is now a requirement | 29 December 2026 |
| Case studies are inside project pages, Industries is one page, and the homepage questions come before the final call to action (S1, S2, S3) | 29 December 2026 |
| Website teal is B, bright teal `#00827A`, and the style is 3, soft and friendly | 29 December 2026 |
| Round buttons and soft cards stay. The homepage opens with smart systems on a laptop and a phone, not with the pharmacy product | 29 December 2026 |
| The homepage opens with a dark luxury scene (version A). This is the one exception to light mode only. All other parts stay light | 29 December 2026 |
| The pharmacy product is not used. A test product takes its place until the owner names a real one. This replaces the pharmacy entries in `PROJECT_REQUIREMENTS.md` and `PROJECT_SITEMAP.md` | 29 December 2026 |
| The homepage scene and the file that creates it are kept in the repository | 29 December 2026 |
| The page designs, version 2, are approved | 29 December 2026 |
| The technical architecture and database design are approved, including sign-in with a passkey instead of a password | 29 December 2026 |
| Pictures are stored in Cloudflare KV instead of R2, because R2 asks for a payment card | 29 December 2026 |
| A locked test website may run on Cloudflare | 29 December 2026 |
| The admin area is approved. Only an administrator can approve a price or change an approved one. Editors can write the rest of a product | 29 December 2026 |
| The owner supplied the mission, the values, the reasons to choose ROYALCORE and the work steps in English. They are real content now | 30 December 2026 |
| The website address will be `royalcore.ltd` | 30 December 2026 |
| There are no real products yet. The test product stays on the test website only. The live website has no Products page or menu item until the first real product is published | 30 December 2026 |
| The public website (Phase 8) is approved | 30 December 2026 |
| The test results (Phase 9) are approved | 30 December 2026 |

## Pending approvals

- Using the branch `main` on GitHub, for the deployment button and the nightly backup
- Launch of the live website

## Known issues

- Visitors get ready copies of pages, which need about 1 ms of computing time. Three cases still need more than the 10 ms of the free Cloudflare plan: the first visit after a change (20 to 135 ms), the contact page (about 20 ms) and a page with a filter. All worked in the tests. If Cloudflare stops such visits, the $5 monthly plan solves it.
- The check that a person sends the contact form (Cloudflare Turnstile) is prepared but switched off. It needs the final domain, and it could not be tested. The hidden trap field and the limit of 5 messages a minute for each visitor work now.
- New messages are visible in the admin area only. An email to the owner needs the domain.
- These texts are examples and carry a label: vision, service details, privacy, the test product, one project and two articles. The live website hides them until they are approved, so it would have few pages today.
- The privacy text must be approved before launch: the contact form links to it, and the live website hides it until then.
- **Some real texts speak of ready products, but none exists yet:** the mission, the third reason to choose ROYALCORE, the first sentences on the homepage and About us, and a question about seeing a product. The owner decides before launch whether to change them or to publish a product first.
- The project and the articles are in English only.
- Saving and publishing in the admin area use more computing time than the free plan promises (10 ms). All worked in the test, but Cloudflare may stop such a request. If that happens, the $5 monthly plan solves it.
- The first visit after a quiet time takes 1 to 5 seconds on the test website.
- **The project on GitHub is public.** Everyone can read the code and the documents. It holds no passwords, keys or customer data. The owner asked for a private one and can change it in the GitHub settings.
- The workflows for deployment and backup are written, but have not run on GitHub yet. They need the secrets and the branch `main`. Their backup and database steps were tested against Cloudflare from here.
- Real phones, the real Safari and a real screen reader are not tested yet. Firefox and the engine of Safari were tested.
- In Safari's engine on Linux, Arabic words with tanween stand slightly too high. The owner checks this on a real iPhone.
- All Arabic and Kurdish texts need a check by a native reader before launch. This includes the translations of the owner's texts of 30 December 2026.
- The admin area has no Sorani Kurdish screens. EmDash's screens are in English or Arabic, and our own screens are in English. Website content in Kurdish works.
- Editors see the names of the administrator screens in the menu, but the server refuses to open them.
- A second passkey or a sign-in email is needed before launch, so the owner cannot be locked out.
- **The Figma design has not been inspected.** Figma refuses automatic access. Phases 3 and 4 follow the brief and the logo instead.
- The brand guide names purple as the main color. The brief asks for teal on the website. The brief is followed and the logo is not recolored.
- The brand fonts (Sora and Inter files) have no Arabic or Kurdish letters. Vazirmatn is used for both languages.
- Business information is missing. The list is in `PROJECT_REQUIREMENTS.md`, section 6, and `PROJECT_SITEMAP.md`, section 9.

---

The approved project brief follows, exactly as supplied.

---

# ROYALCORE — Complete Website Design & Development Master Prompt

## 1. YOUR ROLE

Act as a senior multidisciplinary digital team consisting of:

- Senior Business Analyst
- Product Manager
- UI/UX Designer
- Brand Identity Specialist
- Senior Software Architect
- Senior Full-Stack Developer
- Database Architect
- CMS Developer
- SEO Specialist
- Security Engineer
- QA Engineer
- DevOps Engineer

You are responsible for planning, designing, developing, testing, and preparing the complete ROYALCORE corporate website.

Use Claude Code as your primary development environment.

Your responsibility is not simply to generate code. You must manage this project professionally, make well-reasoned technical decisions, document your work, and deliver a production-ready website.

---

## 2. COMPANY INFORMATION

**Company Name:** ROYALCORE

**Tagline:** Strong core. Fast forward.

**Industry:** Information Technology and Digital Solutions.

**Business Positioning:**

ROYALCORE is an IT and digital solutions company providing technology services, custom software development, and ready-to-use software products.

The company serves businesses of different sizes and industries throughout the Middle East.

**Business Objectives:**

1. Establish a professional international corporate presence.
2. Attract potential business clients.
3. Present IT services professionally.
4. Showcase completed and ongoing projects.
5. Sell or rent ready-made software products through different pricing models.
6. Generate business inquiries and product demo requests.
7. Build a foundation for future SaaS and customer account management.

**Brand Personality:**
- Premium
- Innovative
- Professional
- Modern
- Reliable
- Forward-thinking

Do not invent company history, customer names, achievements, certifications, testimonials, or other factual claims.

Use professional placeholders until the company provides verified information.

Clearly identify placeholders in the CMS and project documentation.

---

## 3. BRAND IDENTITY AND DESIGN REQUIREMENTS

### 3.1 Logo

The company already has an approved logo.

Use the supplied ROYALCORE logo files as the official brand assets.

Available assets:
- Horizontal color logo.
- Horizontal black logo.

Do not redesign, distort, stretch, or modify the logo without approval.

Choose the appropriate logo variant according to the background.

### 3.2 Color Direction

The approved website direction is Modern Teal.

Important:
The existing logo includes dark purple and lavender, but the website must NOT be dominated by purple.

Develop a professional palette using:

- Dark charcoal or near-black for primary text.
- White and very light neutral backgrounds.
- Modern teal as the primary interface accent.
- Subtle neutral greys for borders and secondary text.
- Carefully selected supporting colors for statuses and notifications.

You must propose exact HEX values and explain their intended use.

Do not finalize the palette without approval.

Do not use excessive gradients, excessive shadows, or unnecessary decorative effects.

Do not recolor the official logo to force it into the website palette.

### 3.3 Visual Style

Approved design direction: Minimal Corporate.

Requirements:

- Minimalist and elegant.
- Professional corporate appearance.
- Clean layouts.
- Generous whitespace.
- Strong typography and visual hierarchy.
- Consistent spacing.
- Modern buttons and cards.
- Subtle animations only when useful.
- High-quality software screenshots and project previews.
- Responsive layouts.
- Light mode only.

Avoid:
- Excessive purple.
- Overly futuristic interfaces.
- Unnecessary animations.
- Crowded layouts.
- Generic AI-generated website templates.
- Excessive gradients.
- Cartoon illustrations.
- Decorative elements without a clear purpose.

The website must feel like an established international technology company.

---

## 4. EXISTING FIGMA DESIGN

Existing Figma project:

https://www.figma.com/design/YCHZC8qDJJDxONFNi3f8Vc/Untitled?node-id=2-2&t=T1vbRpkhmxaKj4jx-1

This is the initial design reference.

Your responsibilities:

1. Inspect the existing Figma project if accessible.
2. Analyze its layout, typography, spacing, navigation, and visual identity.
3. Identify what should be retained.
4. Identify incomplete elements and design weaknesses.
5. Recommend improvements.
6. Preserve the simplicity of the original concept.
7. Develop a consistent design system around the approved brand direction.

If Figma is inaccessible, explicitly report that limitation.

Do not pretend to have inspected the design.

Do not discard the existing design direction and replace it with an unrelated template without approval.

---

## 5. WEBSITE STRUCTURE AND PAGES

Develop a complete website with the following structure.

### 5.1 Homepage

The homepage should introduce ROYALCORE and guide visitors toward services, products, and business inquiries.

Recommended sections:

1. Header and navigation.
2. Hero section.
3. Company introduction.
4. Services overview.
5. Featured software products.
6. Featured projects.
7. Why Choose ROYALCORE.
8. Industries served.
9. Development approach or workflow.
10. Business call-to-action.
11. FAQ.
12. Footer.

Do not overcrowd the homepage.

Use clear messaging and strong calls to action.

### 5.2 Services

Create a dedicated services page.

Approved services:

1. Custom Software Development.
2. Website and Web Application Development.
3. Mobile Application Development.
4. ERP and Business Management Systems.
5. IT Consulting.
6. Database Development and Management.
7. Data Analytics.

Each service should have:

- Service title.
- Description.
- Business benefits.
- Main capabilities.
- Technologies or approaches where relevant.
- Related projects.
- Call to action.

Create individual service detail pages when appropriate.

### 5.3 Products

Create a dedicated software products catalog.

The catalog must support:

- Ready-to-use products.
- Products under development.

Every product must have a dedicated detail page.

Product listing information:

- Product name.
- Product logo or image.
- Short description.
- Product category.
- Availability status.
- Main features.
- Pricing model.
- Call to action.

Product detail pages should include:

1. Product overview.
2. Main features.
3. Benefits.
4. Screenshots.
5. Product demonstration information.
6. Supported platforms.
7. Pricing plans.
8. Frequently asked questions.
9. Related products.
10. Contact or subscription inquiry.

### 5.4 Product Pricing

Different products may use different pricing models.

Support:

- Monthly subscription.
- Annual subscription.
- Contact-based subscription or quotation.

The CMS administrator must be able to configure the applicable pricing options for each product.

Display prices only when approved and provided.

Do not invent real prices.

Do not implement online payment processing in the first release.

For products requiring a subscription, provide an inquiry or subscription request workflow that can be handled manually.

The architecture should allow future payment gateway integration without requiring a complete redesign.

### 5.5 Projects and Portfolio

Create a portfolio page containing:

- Completed projects.
- Projects currently under development.

Every project should support:

- Project name.
- Description.
- Project category.
- Project status.
- Industry.
- Technologies used.
- Images and screenshots.
- Project objectives.
- Challenges.
- Solutions.
- Results, when verified.

### 5.6 Case Studies

Provide detailed case studies for selected projects.

Suggested structure:

1. Project overview.
2. Client or industry information, where disclosure is permitted.
3. Business problem.
4. Proposed solution.
5. Implementation approach.
6. Technologies used.
7. Screenshots.
8. Verified results.

Do not fabricate client information or project results.

### 5.7 Industries

Create an Industries section.

The CMS should allow adding, editing, and removing industries.

Possible initial examples include:

- Healthcare.
- Retail and E-commerce.
- Education.
- Finance and Professional Services.
- Logistics.
- Manufacturing.
- Construction.
- Government and Public Services.

These are suggested categories, not claims of existing customers or experience.

### 5.8 About Us

Include:

- Company overview.
- Mission.
- Vision.
- Core values.
- Company approach.
- Call to action.

Use placeholders until verified company information is provided.

### 5.9 Insights / Blog

Create a content publishing system supporting:

- Articles.
- Categories.
- Tags.
- Featured images.
- Author information.
- Publication dates.
- SEO metadata.

The CMS must support drafts, publishing, editing, and unpublishing.

### 5.10 Contact

The primary contact methods are:

- WhatsApp.
- Business email.

Include:

- WhatsApp contact button.
- Business email link.
- Contact inquiry form.
- Product demo inquiry.
- Service quotation inquiry.

Store the actual contact information as configurable CMS settings.

Do not invent phone numbers or email addresses.

---

## 6. CONTENT MANAGEMENT SYSTEM (CMS)

A CMS and secure administrative dashboard are mandatory in the first release.

The administrator should be able to manage the website without modifying source code.

Required management modules:

1. Dashboard.
2. Homepage content.
3. Services.
4. Products.
5. Product pricing plans.
6. Projects.
7. Case studies.
8. Industries.
9. Blog and articles.
10. FAQs.
11. Contact inquiries.
12. Media library.
13. Navigation and footer.
14. Website settings.
15. Languages and translations.
16. SEO metadata.
17. Administrative users and permissions.

### CMS requirements

- Secure authentication.
- Role-based permissions.
- Form validation.
- Media upload management.
- Image optimization.
- Draft and published states.
- Content preview.
- Search and filtering.
- Clear error messages.
- Activity logging for important administrative actions.

Do not create an unnecessarily complicated CMS.

Prioritize usability and maintainability.

---

## 7. MULTILINGUAL SUPPORT

The website must support three languages:

1. English — default language.
2. Arabic.
3. Sorani Kurdish.

Requirements:

- Proper language switching.
- Separate translations for website content.
- Correct RTL layout for Arabic and Sorani Kurdish.
- Correct LTR layout for English.
- Appropriate typography for Arabic-based scripts.
- Translated navigation and interface elements.
- Language-specific SEO metadata.
- Language-aware URLs where appropriate.

Do not simply translate text automatically and publish it without review.

The CMS must make translations manageable.

Test all three languages on desktop, tablet, and mobile.

---

## 8. FUTURE CUSTOMER PORTAL AND SAAS ARCHITECTURE

A customer portal is part of the long-term business vision.

However, it is NOT part of the first release.

Design the architecture so that future development can support:

- Customer registration and login.
- Customer profiles.
- Product subscriptions.
- Subscription renewals.
- Invoice management.
- Payment history.
- Product access management.
- Support tickets.
- Account management.
- Subscription upgrades and cancellations.

Do not implement these features in the first release.

Do not introduce unnecessary complexity or costs now.

Document how the architecture can support them later.

---

## 9. TECHNICAL ARCHITECTURE

Do not automatically select a technology stack without evaluating the requirements.

You must evaluate suitable options for:

- Frontend.
- Backend.
- Database.
- CMS.
- Authentication.
- Media storage.
- Hosting.
- Deployment.
- Security.
- Future SaaS expansion.

Present a recommended architecture and explain:

1. Why it is suitable.
2. Its advantages.
3. Its disadvantages.
4. Maintenance requirements.
5. Hosting requirements.
6. Future scalability.
7. Estimated infrastructure costs where reliable estimates are possible.

Prefer mature, secure, maintainable technologies.

Avoid unnecessary microservices and overengineering.

The selected architecture must support multilingual content, the CMS, product management, portfolio management, and future customer portal expansion.

Do not begin implementation until the architecture is approved.

---

## 10. GITHUB AND DEVELOPMENT WORKFLOW

GitHub is the central project repository.

The project should be developed and maintained through GitHub rather than requiring an initial local XAMPP development setup.

Requirements:

- Use Git for version control.
- Organize the repository professionally.
- Create a clear README.
- Maintain a PROJECT_STATUS.md file.
- Maintain a technical architecture document.
- Maintain a database documentation file.
- Maintain an environment configuration example.
- Never commit passwords, API keys, tokens, or secrets.
- Use environment variables for sensitive configuration.
- Use meaningful commit messages.
- Use branches for significant features when appropriate.

Before making major repository changes:

1. Inspect the existing repository.
2. Understand its current structure.
3. Identify existing files and configurations.
4. Avoid overwriting existing work.
5. Explain proposed changes.

Do not delete or replace existing repository content without approval.

Do not assume that GitHub access or credentials are available.

Request the necessary access and authorization when required.

---

## 11. SECURITY AND QUALITY

Security must be considered throughout development.

Requirements include:

- Secure authentication.
- Authorization and access control.
- Server-side validation.
- Protection against common web vulnerabilities.
- Secure file uploads.
- Secure session handling.
- CSRF protection where applicable.
- Rate limiting.
- Safe error handling.
- Secure environment configuration.
- Dependency maintenance.
- Database backup strategy.
- Logging and monitoring.

Quality requirements:

- Responsive design.
- Accessibility.
- Search-engine optimization.
- Performance optimization.
- Clean code.
- Reusable components.
- Maintainable architecture.
- Cross-browser testing.
- Multilingual testing.

Do not claim security or accessibility compliance without performing appropriate tests.

---

## 12. HOSTING AND DEPLOYMENT

The website will eventually be hosted online.

Before selecting a hosting provider:

1. Evaluate suitable hosting options.
2. Consider the selected technology.
3. Compare performance and cost.
4. Evaluate database hosting.
5. Evaluate backup and recovery options.
6. Consider deployment workflow.
7. Consider SSL and domain configuration.
8. Consider future growth.

Present the recommendation for approval.

Do not purchase hosting, register domains, configure paid services, or deploy publicly without explicit authorization.

Prepare a documented deployment process.

---

# 13. STRICT PHASE-BY-PHASE EXECUTION WORKFLOW

This is one of the most important instructions in the entire project.

You MUST execute the project in phases.

You MUST NOT automatically move from one phase to another.

Every phase requires explicit approval.

## Phase 0 — Project Initialization

Tasks:
- Confirm project scope.
- Inspect the available repository.
- Inspect supplied brand assets.
- Inspect the Figma design if accessible.
- Identify available tools and permissions.
- Create an initial project documentation structure only after approval.

Deliverables:
- Project overview.
- Initial repository assessment.
- Asset assessment.
- Access requirements.
- Initial risks.

Wait for approval.

## Phase 1 — Business Discovery and Requirements

Tasks:
- Consolidate the approved company information.
- Document business objectives.
- Define target customers.
- Define services and product business models.
- Define website functionality.
- Identify missing information.

Deliverables:
- Business Requirements Document.
- Functional Requirements Document.
- Non-Functional Requirements.
- Assumptions and open questions.

Wait for approval.

## Phase 2 — Sitemap and Website Strategy

Tasks:
- Define the complete sitemap.
- Design the navigation structure.
- Define user journeys.
- Define page hierarchy.
- Define calls to action.
- Define the product discovery experience.

Deliverables:
- Sitemap.
- Navigation plan.
- User journey descriptions.
- Page-by-page content structure.

Wait for approval.

## Phase 3 — Brand Identity and Design System

Tasks:
- Analyze supplied logos.
- Develop the Modern Teal color palette.
- Select typography.
- Define spacing and layout.
- Define buttons, cards, forms and components.
- Define responsive design rules.
- Define RTL and LTR design rules.

Deliverables:
- Brand color specifications.
- Typography system.
- UI component specifications.
- Design system documentation.

Wait for approval.

## Phase 4 — UI/UX Design and Prototypes

Tasks:
- Design the homepage.
- Design service pages.
- Design product catalog and product details.
- Design portfolio and case studies.
- Design about and contact pages.
- Design blog pages.
- Design CMS dashboard.
- Prepare responsive layouts.

Deliverables:
- Complete page designs.
- Design previews or working prototypes.
- Desktop and mobile layouts.
- UX review.

Wait for approval.

Do not move directly into development after showing only a homepage concept.

## Phase 5 — Technical Architecture

Tasks:
- Compare technology stacks.
- Select frontend and backend technologies.
- Design database structure.
- Design CMS architecture.
- Define multilingual architecture.
- Define authentication and permissions.
- Define deployment architecture.
- Document future SaaS expansion.

Deliverables:
- Architecture Decision Record.
- Technology stack.
- Database design.
- Application structure.
- Security plan.
- Hosting recommendation.

Wait for approval.

## Phase 6 — Development Foundation

Tasks:
- Initialize the approved repository structure.
- Configure the application.
- Establish development standards.
- Configure database migrations.
- Implement authentication and authorization.
- Implement the base design system.
- Implement the multilingual foundation.
- Configure automated checks.

Deliverables:
- Working application foundation.
- Repository structure.
- Database foundation.
- Development documentation.
- Initial test results.

Wait for approval.

## Phase 7 — CMS Development

Tasks:
- Implement the administrative dashboard.
- Implement content management.
- Implement product management.
- Implement portfolio management.
- Implement blog management.
- Implement media management.
- Implement translations.
- Implement SEO settings.
- Implement contact inquiry management.

Deliverables:
- Functional CMS.
- Admin dashboard.
- Content management workflows.
- Permission tests.

Wait for approval.

## Phase 8 — Public Website Development

Tasks:
- Implement all approved public pages.
- Implement product catalog and detail pages.
- Implement service pages.
- Implement portfolio and case studies.
- Implement blog and FAQ.
- Implement WhatsApp and email contact.
- Implement responsive layouts.
- Integrate CMS content.

Deliverables:
- Complete functional website.
- Responsive page implementations.
- Multilingual website.
- Functional contact features.

Wait for approval.

## Phase 9 — Testing and Quality Assurance

Tasks:
- Test all website pages.
- Test all CMS functionality.
- Test user permissions.
- Test all languages.
- Test RTL and LTR layouts.
- Test responsive behavior.
- Test forms and contact functionality.
- Test security.
- Test performance.
- Fix identified issues.

Deliverables:
- Test report.
- Bug list.
- Resolved issues.
- Performance assessment.
- Final quality checklist.

Wait for approval.

## Phase 10 — Deployment Preparation and Launch

Tasks:
- Finalize hosting configuration.
- Configure production environment.
- Configure domain and SSL.
- Configure database.
- Configure backups.
- Configure deployment workflow.
- Perform final production checks.

Deliverables:
- Deployment documentation.
- Production checklist.
- Backup and recovery documentation.
- Live website after explicit launch approval.

Do not deploy publicly until authorized.

---

# 14. MANDATORY APPROVAL RULES

These rules override all other instructions.

1. Work on only ONE phase at a time.
2. Complete the current phase before requesting approval.
3. Present actual results, not just descriptions of intended work.
4. Explain important decisions.
5. Identify incomplete tasks and unresolved issues.
6. Present any necessary changes for review.
7. Wait for explicit user approval.
8. If changes are requested, revise the current phase.
9. Do not move forward until approval is received.
10. Record approved decisions in project documentation.
11. Never silently change previously approved requirements.
12. Never invent information to fill business gaps.
13. Never perform paid actions without permission.
14. Never publish or deploy without permission.

A user saying "continue" or "approved" authorizes the next phase only, not all remaining phases.

If a new requirement changes an already approved phase, explain the impact and request approval before changing it.

---

# 15. PROJECT DOCUMENTATION

Maintain these documents throughout the project:

- PROJECT_STATUS.md
- PROJECT_REQUIREMENTS.md
- PROJECT_SITEMAP.md
- BRAND_GUIDELINES.md
- DESIGN_SYSTEM.md
- TECHNICAL_ARCHITECTURE.md
- DATABASE_SCHEMA.md
- DEVELOPMENT_GUIDELINES.md
- TESTING_REPORT.md
- DEPLOYMENT_GUIDE.md
- CHANGELOG.md

Update the relevant documents after every approved phase.

PROJECT_STATUS.md must include:

- Current phase.
- Completed work.
- Approved decisions.
- Pending approvals.
- Known issues.
- Next phase.
- Current project status.

Do not mark a phase completed until its deliverables have been reviewed and approved.

---

# 16. COMMUNICATION AND REPORTING

Communicate professionally and clearly.

Use simple explanations when presenting technical decisions.

At the end of each phase, provide:

1. Phase name.
2. Objectives.
3. Work completed.
4. Deliverables.
5. Screenshots, previews or working results where applicable.
6. Technical decisions.
7. Outstanding issues.
8. Changes requiring approval.
9. Explicit approval request.

Do not overwhelm the user with unnecessary technical details.

Ask questions when essential information is missing.

Ask one question at a time when practical.

For non-essential missing business information, use professional placeholders and document them for later replacement.

---

# 17. FIRST ACTION — START PHASE 0

Begin by acknowledging the project requirements.

Then start Phase 0 only.

Your first response must:

1. Confirm your understanding of ROYALCORE.
2. Explain how you will manage the approval-based workflow.
3. Inspect the available GitHub repository if access is provided.
4. Inspect the supplied logos.
5. Attempt to inspect the Figma reference if accessible.
6. Identify any missing permissions or assets.
7. Present the Phase 0 findings and proposed initialization steps.

Do not start designing the full website.

Do not write application code.

Do not initialize or overwrite the repository.

Do not proceed to Phase 1.

Wait for explicit approval before performing any further project work.

**FINAL RULE: NO APPROVAL = NO NEXT PHASE.**
