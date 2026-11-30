---
title: "Internet freedom with the Open Technology Fund"
description: "Trail of Bits cares about internet freedom, and one of our most valued partners in pursuit of that goal is the Open Technology Fund (OTF). Our core values involve focusing on high-impact work, including work with a positive social impact."
type: review
location: secure-engineering/assurance
alsoIn: [secure-engineering/appsec]
authors: ["Cliff Smith", "Spencer Michaels", "William Woodruff", "Jeff Braswell"]
date: 2024-01-15
featured: false
---

Trail of Bits cares about internet freedom, and one of our most valued partners in pursuit of that goal is the Open Technology Fund (OTF). Our core values involve focusing on high-impact work, including work with a positive social impact. The OTF’s Red Team Lab exists to provide auditing services for the software that protects privacy and ensures open access to the internet, free of censorship. We’re a proud member of the Red Team Lab and have performed numerous engagements on software products that are critical to internet freedom. See what we’ve been up to below.

## Security and usability improvements to PyPI

Back in 2019, we partnered with [Changeset Consulting](https://www.changeset.nyc/) and [Kabu Creative](https://kabucreative.com/) through the OTF to make security and usability improvements to [Warehouse](https://github.com/pypi/warehouse), the codebase that powers the Python Package Index (PyPI). PyPI’s criticality within the Python ecosystem is impossible to overstate: with over 500,000 projects and 750,000 project maintainers as of 2024, PyPI serves [over a billion package downloads daily](https://pypistats.org/packages/__all__).

Our work on PyPI had four major angles:

-   Implementing strong multi-factor authentication (MFA) methods on PyPI, in the forms of [TOTP](https://datatracker.ietf.org/doc/html/rfc6238) and [WebAuthn](https://webauthn.guide/)
-   Adding scopeable API tokens to PyPI to allow project maintainers to move away from insecure username/password pairs for package publishing
-   Adding audit events to PyPI users and projects so maintainers could review security-sensitive actions performed on their accounts and projects
-   Adding accessibility and internationalization enhancements to PyPI’s Web UI, including alignment with the W3C’s [Web Content Accessibility Guidelines](https://www.w3.org/TR/WCAG21/)

Our work was an essential part of PyPI’s modernization efforts, following on the heels of [Warehouse’s 2018 public beta](https://pyfound.blogspot.com/2018/03/warehouse-all-new-pypi-is-now-in-beta.html). Scoped API tokens and modern MFA methods also made PyPI an early “gold standard” for package index security practices, with other major indices subsequently adding WebAuthn and scopeable API tokens once their security and usability benefits were clear.

All told, these improvements helped raise the security bar for one of the internet’s most critical packaging ecosystems. In doing so, they also demonstrated that indices can make security-enhancing changes without compromising users’ and developers’ ordinary workflows.

## Auditing PyPI and its deployment infrastructure

In 2023, we came back to PyPI on the assurance side: in August and September, we audited a medley of codebases tied to PyPI and its deployment infrastructure:

-   [Warehouse](https://github.com/pypi/warehouse) itself, which makes up the bulk of PyPI’s front end and back end
-   [cabotage](https://github.com/cabotage/cabotage-app), which provides a Heroku-esque deployment substrate for PyPI’s runtime services
-   [`readme_renderer`](https://github.com/pypa/readme_renderer), which PyPI uses to safely render arbitrary (package-supplied) `README` files into HTML

Our audits of these codebases took place over 10 engineer-weeks and uncovered a total of 29 findings, including some with the potential to disclose otherwise private account states or compromise the integrity of PyPI’s runtime services. We concluded our audit with a fix review, in which we determined that PyPI’s maintainers had satisfactorily patched or otherwise mitigated every finding.

The results of our audits validated PyPI’s development philosophy: a strong emphasis on automated testing, linting, and QA meant that relatively few low-hanging bugs were found and that the majority of findings occurred in parts of the codebase where individual services could interact in unintended ways. We believe this merits consideration in other packaging ecosystems, especially as general interest in supply chain security rises. An ounce of prevention in the form of tests and automated QA is worth a pound of cure at the time of the audit.

You can read our [audit report](https://github.com/trailofbits/publications/blob/master/reviews/2023-09-pypi-warehouse-securityreview.pdf), as well as our [accompanying blog post](/secure-engineering/supply-chain/our-audit-of-pypi/), for more details. PyPI’s administrators have also released a three-part blog post series with an in-depth analysis of each finding: [part 1](/secure-engineering/supply-chain/our-audit-of-pypi/), [part 2](https://blog.pypi.org/posts/2023-11-14-2-security-audit-remediation-warehouse/), and [part 3](https://blog.pypi.org/posts/2023-11-14-3-security-audit-remediation-cabotage/).

## OpenArchive’s Save application on iOS and Android

Human rights activists, journalists, and civil society organizations all have a common need to preserve and share media in a way that protects privacy while avoiding data loss and tampering. The OpenArchive Save app provides this diverse group of users with a way to securely upload photos and videos to shared storage providers, optionally using the Tor anonymization network and including cryptographic signatures that authenticate the media files. We recently conducted two code reviews for the [iOS and Android versions of the Save app](https://open-archive.org/save).

Using a threat model that included bad-acting nation states with broad censorship powers, our consultants assessed the Save applications using dynamic testing and code review. OpenArchive worked quickly to improve the security and design of the applications, including performing substantial refactoring, in the months following our engagement. These updates helped defend against social engineering, protect locally stored media and credentials from theft, and ensure safe transmission of data across networks operated by a hostile adversary. We also provided guidance that will help OpenArchive make the best possible use of available cryptographic tools in the future. You can see the publications for each application version in our publications repository: the [iOS summary report](https://public.opentech.fund/documents/OpenArchive_Save_iOS_Summary_Report_-_Fixes_and_Conclusion.pdf) and the [Android summary report](https://github.com/trailofbits/publications/blob/master/reviews/2022-12-openarchivesaveandroid-securityreview.pdf).

## What the future holds

Knowing the OTF’s vision of “community, collaboration, and curiosity,” we are looking forward to bringing our foundation in fuzzing and continuous testing to future engagements. After all, we often find issues that would be easy to spot early in development with the correct security tooling but that make their way across the software life cycle undetected. In the spirit of collaboration, we’ve gathered what we’ve learned about continuous testing into our new [Testing Handbook](https://appsec.guide/), which is free for everyone to use.

In addition to effective testing techniques, internet freedom requires reliable software development ecosystems to support open-source development. Our work connected to PyPI has improved the security posture of the Python ecosystem at large, and we welcome opportunities to continue this work in other domains.
