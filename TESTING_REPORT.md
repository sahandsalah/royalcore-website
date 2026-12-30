# ROYALCORE Website: Testing Report

Phase 9, tested on 30 December 2026. Waiting for approval.

**Result:** the website works in three languages, in Chromium, Firefox and the engine of Safari. Testing found 10 problems. 9 are fixed and tested again, and 1 small one stays open. No serious security problem was found. This does not mean that the website is free of all faults: section 7 lists what could not be tested here.

## 1. What was tested

| Area | How | Result |
|---|---|---|
| Automatic tests | 112 tests of the code and 94 tests in a real browser, run on every change | All pass |
| All pages | 33 page addresses in English, Arabic and Kurdish | All open, no broken pictures or files |
| Browsers | Chromium, Firefox 162 and WebKitGTK 2.52 (Safari's engine on Linux). In Firefox and WebKit: 66 page views each, and six actions: phone menu, language, header, questions, pictures, contact form | All pass |
| Screen sizes | 320 to 1920 pixels wide | No sideways scrolling |
| Direction | Right to left in Arabic and Kurdish, left to right in English | Correct |
| Contact form | Mistakes, Arabic digits, sending, sending without JavaScript, sending by keyboard, damaged and very large messages, many messages in a row | Works. The seventh message in a row is refused |
| Admin area | All 8 content types: create, change, publish, take down, delete, restore, delete for good. Pictures, prices, inquiries, menus, contact details, activity | Works |
| Permissions | A stranger tried 343 admin operations, an editor tried 334 | A stranger gets no private data. An editor is refused users, settings and other administrator work |
| Live website mode | The live version, with the content of the test website | Examples are hidden everywhere |
| Without JavaScript | Reading, links and the contact form | Works |

## 2. Bug list

| # | Problem | Importance | Status |
|---|---|---|---|
| 1 | EmDash's own search address and extra site maps showed example content that the pages hide | High for the live website | Fixed: closed to visitors |
| 2 | Links to `/en/projects` and `/en/insights` offered Arabic and Kurdish pages that do not exist | Medium | Fixed: only existing languages are announced, and visitors see "not translated yet" with a link to English |
| 3 | A link shared on WhatsApp or social media had no picture | Medium | Fixed: the homepage scene, one picture for each language |
| 4 | The Arabic homepage title covered the bright laptop and was hard to read on computers | Medium | Fixed: the title uses two lines |
| 5 | A damaged contact form caused a server error, and a very large one was processed | Medium | Fixed: both are refused |
| 6 | Strangers could create useless "outside program" records in the database | Medium | Fixed: this part of EmDash is not used and is closed |
| 7 | Services page: a heading level was skipped, which confuses screen readers | Low | Fixed |
| 8 | Safari's engine showed the subject list of the contact form in grey | Low | Fixed |
| 9 | EmDash's connection for AI programs was on, but not used | Low | Fixed: switched off |
| 10 | In Safari's engine on Linux, Arabic words with tanween (such as أيضاً) stand slightly too high | Low | Open. It happens with every font, also the computer's own, so it comes from that browser. Please check on a real iPhone |

Problems 1 to 7 have an automatic test, which fails without the fix. Problems 8 and 9 were checked by hand.

## 3. Security

**Checked and passed**

- The test website refuses every address without the key.
- Scripts and database commands typed into the form or the address do nothing.
- Forms sent from other websites are refused.
- Private files of the server cannot be opened.
- Uploads: files that only pretend to be pictures are refused.
- Security headers are sent, and scripts written into a page are blocked.
- No known security reports for any package used (`pnpm audit`).
- No keys or passwords in the repository, in its history or in the files sent to visitors.

**Not covered:** an examination by an outside security company, and heavy attacks. This report does not claim full security.

## 4. Accessibility

**Checked and passed:** automatic accessibility rules (axe, WCAG 2.2 A and AA) on the pages, every link and button reachable by keyboard with a visible frame, the contact form by keyboard only, larger text spacing, size of buttons, reduced motion, and heading order.

**Not covered:** a person using a real screen reader. For this reason, the website cannot claim that it meets WCAG 2.2 AA in full.

## 5. Performance

Lighthouse, measured on the test computer before the last fixes:

| Page | Performance | Accessibility | Best practices | Main content visible after |
|---|---|---|---|---|
| Homepage, phone | 99 | 100 | 100 | 1.8 s |
| Homepage, computer | 100 | 100 | 100 | 0.5 s |
| Arabic homepage, phone | 98 | 100 | 100 | 2.2 s |

The search score is 69 because the test website asks search engines to stay away. The live website does not.

On Cloudflare, with the last fixes:

| Check | Result |
|---|---|
| 200 page views, 20 at the same time | All worked. The answer starts after 0.25 s (median), at most 0.96 s |
| Computing time for each page (median) | 12 to 44 ms. Homepage 20 to 25 ms |
| Highest computing time | 137 ms |
| Stopped by Cloudflare | None of 517 requests |

**The free Cloudflare plan promises only 10 ms for each visit, and almost every page needs more.** Nothing was stopped in the tests, but Cloudflare may do so. Phase 10 keeps ready copies of the pages, which needs the real domain. If that is not enough, the $5 monthly plan solves it.

## 6. Final quality checklist

| Item | Status |
|---|---|
| All pages open in three languages | Yes |
| Phone, tablet and computer | Yes, in simulated sizes |
| Chromium, Firefox, Safari's engine | Yes |
| Contact form and message limit | Yes |
| Admin area and permissions | Yes |
| Examples hidden on the live website | Yes |
| Security test inside this project | Yes |
| Automatic accessibility rules and keyboard | Yes |
| Speed | Yes. Computing time is above the free plan's promise |
| Real iPhone and Android phone | **Owner**, list below |
| Arabic and Kurdish read by a native reader | **Owner**, before launch |
| Privacy text approved | **Owner**, before launch |
| Texts about ready products, which do not exist yet | **Owner**, before launch |
| Protection against automatic messages (Turnstile), email alert, domain, backup and restore test | Phase 10 |

## 7. What could not be tested here

- Real phones and the real Safari.
- A real screen reader.
- The admin area in Firefox and Safari. It was tested in Chromium.
- How WhatsApp shows a shared link. The test website is locked, so WhatsApp cannot read it. The picture and its address are correct.
- Turnstile and email. Both need the domain.

**Short check for the owner, on a phone:** open the homepage, change the language, open the menu, open a service, send one message in the contact form, tap WhatsApp, and look at the Arabic words with tanween.
