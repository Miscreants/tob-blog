---
title: "How to Harden Your Google Apps"
description: "Never let a good incident go to waste. Today, we’re using the OPM incident as an excuse to share with you our top recommendations for shoring up the security of your Google Apps for Work account."
type: guide
location: secure-engineering/appsec
alsoIn: []
authors: ["Dan Guido"]
date: 2015-07-07
image: ../../assets/og/how-to-harden-your-google-apps.jpg
featured: false
---

> Never let a good incident go to waste.

Today, we’re using the [OPM incident](http://arstechnica.com/security/2015/06/epic-fail-how-opm-hackers-tapped-the-mother-lode-of-espionage-data/) as an excuse to share with you our top recommendations for shoring up the security of your Google Apps for Work account.

[More than 5 million companies](https://www.google.com/work/apps/business/customers/) rely on Google Apps to run their critical business functions, like email, document storage, calendaring, and chat. As a result, a huge amount of data pools inside Google Apps just waiting for an attacker to gain access to it. In any modern company, this is target #1.

This guide is for small businesses who want avoid the worst security problems while expending minimal effort. If you’re in a company with more than 500 employees, and have dedicated IT staff, this guide is not for you.

## Risks

A lot that can go wrong with computers, even when you eliminate the complexity of client applications and move to a cloud-hosted platform like Google Apps. Many people tend to think too abstractly about security to reason about concrete steps to improve themselves. In this context, here are the attacks we’re concerned about:

-   **Password management.** Users occasionally reuse passwords, surrender them to successful phishing, or lose all of them due to [poor choice of password manager](http://arstechnica.com/security/2015/06/hack-of-cloud-based-lastpass-exposes-encrypted-master-passwords/).
-   **Cross-Site Scripting (XSS).** Google has an enormous number of web applications under active development. They routinely acquire and add new companies to their domain. Some new vulnerabilities might be tucked into this torrent of fresh code. Any one XSS can result in a lost cookie that logs an attacker into your Google account.
-   **Inadvertent Disclosure.** Permissions management is hard. The user interface for Google Docs does not make it easier. Internal documents, calendars, and more can end up publicly available and indexed by search.
-   **Backdoored Accounts.** In the event of a successful compromise of one user’s account, the attacker will seek to preserve access so they can come back later. Backdoored Google Apps accounts can continue to leak emails even after you format an infected computer.
-   **Exploits and Malware.** Even with an all-Chromebook fleet (which we wholeheartedly recommend), there is a chance that computers will get infected and malware will ride on the back of legitimate sessions to gain access to your accounts.

## Top 8 Google Apps Security Enhancements

If you make these few changes, you’ll be miles ahead of most other people and at considerably less risk to any of the above scenarios.

### 1\. Create a secure Super Administrator account

In admin.google.com, create a new admin account for your domain. You’ll only use this account to administer your domain; no email, no chat. Stay logged out of it. Set the secondary, recovery email to a secure mail host (like your personal Gmail). Turn on [2FA](https://www.google.com/landing/2step/) or use a [Security Key](http://googleonlinesecurity.blogspot.com/2014/10/strengthening-2-step-verification-with.html) for both accounts.

![Separate the role for administrative access to your domain](../../assets/posts/how-to-harden-your-google-apps/48bfc735a350270a09e14013960c1498-hu-33c8657d50b7761c.webp)

*Separate the role for administrative access to your domain*

### 2\. Plug the leaks in your email policy

Gmail provides a wealth of options that allow users to forward, share, report, or disclose their emails to third parties. Any of these options could enable an inadvertent disclosure or provide a handy backdoor to an attacker who has lost their primary method of access. Disable read receipts, mail delegation, emailing profiles, automatic forwarding, and outbound gateways.

![Limit what can go wrong with email](../../assets/posts/how-to-harden-your-google-apps/54ae0f1fab9105139f0e6c4c2ce475d9-hu-ad2dfcd577b856fd.webp)

*Limit what can go wrong with email*

![Disable automatic forward](../../assets/posts/how-to-harden-your-google-apps/cb206c018c7423a27575b813a05f9f7b-hu-4cc5f4b9df73b303.webp)

*Disable automatic forward*

![Keep work email configurations clean](../../assets/posts/how-to-harden-your-google-apps/3ecebfaea26091aa098feb653b1defe9-hu-fcb70d30e9554999.webp)

*Keep work email configurations clean*

### 3\. Enable 2-Step Verification (2SV) and review your enrollment reports

2SV (or, as it’s more commonly referred, 2-factor Authentication or 2FA) will save your ass. With 2FA switched on, stolen passwords won’t be enough to compromise accounts. [Hundreds of services](https://twofactorauth.org/) [support it](https://www.turnon2fa.com/). You should [encourage your users](https://support.google.com/a/answer/184711?hl=en) to turn it on everywhere. Heck, just buy a bunch of [Security Keys](http://www.amazon.com/Yubico-Y-123-FIDO-U2F-Security/dp/B00NLKA0D8) and hand them out like health workers would condoms.

![Why is this even an option? Turn it on already!](../../assets/posts/how-to-harden-your-google-apps/1e0a84b78e0d556dada909b73a9d1d69-hu-a55c6bf61de1a791.webp)

*Why is this even an option? Turn it on already!*

Note: The advanced settings expose an option to force 2FA on every user on your domain. To use this feature properly, you must create an [exception group](https://support.google.com/a/answer/2370108) to allow new users to set up their accounts. tl;dr Ignore the enforcement feature and just go bop your users over the head when you see they haven’t turned 2FA on yet.

### 4\. Delete or suspend unmaintained user accounts

Stale accounts have accumulated sensitive data yet have no one to watch over them. Over the lifetime of an account, it may have connected to dozens of apps, left its password saved in mobile and client apps, and shared public documents now left forgotten and unmaintained. Reduce the risk of these accounts by deleting or suspending them.

![Delete or suspend unmaintained accounts](../../assets/posts/how-to-harden-your-google-apps/8c6922376367174fddc0ea03ebdeb20f-hu-776877afb6427984.webp)

*Delete or suspend unmaintained accounts*

### 5\. Reduce your data’s exposure to third parties

The default settings for Mail, Drive, Talk, and Sites can lead to over-sharing of data. Retain the flexibility for employees to choose the appropriate setting, but tighten the defaults to start with the data private and warn users when it is not. Currently, there is no universal control; you have to make changes to each Google app individually.

![Stricter defaults for Drive](../../assets/posts/how-to-harden-your-google-apps/3ece48384ffe076c85c03ea4c7fb56e4-hu-cb07a30edb03499d.webp)

*Stricter defaults for Drive*

![Stricter defaults for Drive](../../assets/posts/how-to-harden-your-google-apps/501396da191606c719763b5f703da597-hu-b4588c83d9cfff02.webp)

*Stricter defaults for Drive*

![Help users recognize who they are talking to](../../assets/posts/how-to-harden-your-google-apps/722575d84cd0996850d868d64ebd1884-hu-f66598854e6dbe05.webp)

*Help users recognize who they are talking to*

![Don’t overstore data if you don’t need to](../../assets/posts/how-to-harden-your-google-apps/c97945c8db214fb0d96e17f438c9d897-hu-6148c08514566bae.webp)

*Don’t overstore data if you don’t need to*

![Help users understand who can see their Site](../../assets/posts/how-to-harden-your-google-apps/14f0bdad2ceeba22abcc6f671e1c8d69-hu-56c13b5c3fc5aa04.webp)

*Help users understand who can see their Site*

### 6\. Prevent email forgery using your domain name

Left unprotected, it is easy for an attacker to spoof an email that looks like it came from your CEO and send it to your staff, partners, or clients. Ensure this does not happen. Turn on [SPF](https://support.google.com/a/answer/178723?hl=en) and [DKIM](https://support.google.com/a/answer/174124?hl=en) to authenticate email for your domain. Both require modifications to TXT records in your DNS settings.

![Turn on DKIM for your domain and get this green check](../../assets/posts/how-to-harden-your-google-apps/d1b23aa4882a5b5aab8667773c28d7b2-hu-79ffc85a173dc7ec.webp)

*Turn on DKIM for your domain and get this green check*

### 7\. Disable services from Google that you don’t need

Cross-site Scripting (XSS) and other client-side web application flaws are an underappreciated method for performing targeted hacks. [DOM XSS](http://www.webappsec.org/projects/articles/071105.html) can be used as a method of persistence. Labelling a bug as “post-authentication” means little when you stay logged into your Google account all day. Disable access to Google services you don’t use. That will help limit the amount of code your cookies are exposed to.

![There are dozens of services you’ll never use. Disable them.](../../assets/posts/how-to-harden-your-google-apps/c5ca2a77d6607160c8d1e8faa77cd18f-hu-5e4b4049f115c9c3.webp)

*There are dozens of services you’ll never use. Disable them.*

### 8\. Set booby traps for the hacker that makes it in anyway

Your defenses will give way at some point. When this happens, you’ll want to know it, fast. Enable [predefined alerts](https://support.google.com/a/answer/3230421) to receive an email when major changes are made to your Google Apps. Turn on alerts for suspicious login activity, admin privileges added or revoked, users added or deleted, and any settings changes. Send the alerts to a normal user, since you wouldn’t be logged into the Super Administrator regularly.

![Turn on alerts and be liberal with who gets them](../../assets/posts/how-to-harden-your-google-apps/c16b7b30d3b780cfd1cbb3fe6962cea9-hu-c3028071a7ba3eb6.webp)

*Turn on alerts and be liberal with who gets them*

## Security Wishlist for Google Apps

Google Apps offers one of the most secure platforms for running outsourced IT services for your company. However, even the configuration above leaves some blind spots.

### Better support for inbound attachment filtering

Attackers will email your users malicious attachments or links. This problem is largely one for the endpoint (and Google offers Chromebooks as one solution), but an email provider can do more to mitigate this tactic.

The Google Apps settings for Gmail offers an “[attachment compliance](http://googleappsupdates.blogspot.com/2015/07/better-email-security-and-compliance.html)” feature that, while not specifically made for security, could be enhanced to protect users from malicious attachments. Gmail could prepend a message to the email subject that includes a warning about certain attachments, quarantining attachments with certain features (e.g. macros), sending attachments to a third-party service for analysis via an ICAP-like protocol, or converting attachments (say, doc to docx).

If we took this idea even further, Gmail could strip the attachments entirely and place them in Google Drive. This would make it easier to remove access to the attachment in the event it was identified as malicious and it would make it easier to perform repeated analyses of past attachments to discover previously unknown malicious content.

![Tune attachment compliance options to protect users from malicious attachments](../../assets/posts/how-to-harden-your-google-apps/47e05b57bc6a3670df8782dbd76dba08-hu-19b51855c2b670da.webp)

*Tune attachment compliance options to protect users from malicious attachments*

### Better management of 2FA enforcement

Google was the first major service provider to roll out 2FA to all their users. Their support for this technology has been nothing short of tremendous. But it’s still too hard to enforce across your domain in Google Apps.

Turning on organization-wide enforcement requires setting up an [exception group](https://support.google.com/a/answer/2370108) and performing extra work each time you add a new user to your domain. Could Google require 2FA on first sign-in, or give new users a configurable X-day grace period during which they could use just a password? How about bulk discounts on [Security Keys](http://www.amazon.com/Yubico-Y-123-FIDO-U2F-Security/dp/B00NLKA0D8)?

### Built-in management and reporting for DMARC

Domain Message Authentication Reporting and Conformance ([DMARC](https://www.virusbtn.com/virusbulletin/archive/2012/03/vb201203-DMARC)), like SPF and DKIM, was designed to enhance the security and [deliverability](https://www.virusbtn.com/virusbulletin/archive/2014/11/vb201411-DMARC) of the email you send. DMARC can help you discover how and when other people may be sending email in your name. If you want to [turn on DMARC for your Google Apps](https://support.google.com/a/answer/2466580?hl=en), you’re pretty much on your own.

Google should make it easier to turn on DMARC and provide the tools to help manage it. This is a no-brainer, and it should be, considering email is their flagship feature.

### End-to-end crypto on all their services

If the data for your organization were stored encrypted on Google servers, you wouldn’t have to worry as much about password disclosures, snooping Google employees, or [security incidents at Google](https://en.wikipedia.org/wiki/Operation_Aurora). Anyone who gained access to your data, but lacked the proper key, would be unable to read it.

Google’s [End-to-End](https://github.com/google/end-to-end) project will help users deploy email crypto. If you want this feature today, the S/MIME standard is supported out-of-the-box on Mail.app, iOS, Outlook, Thunderbird, and more. Amazon WorkMail, a competitor to Google Apps, [allows client-managed keys](https://docs.aws.amazon.com/kms/latest/developerguide/overview.html). By encrypting 100% of your internal email, their contents are unreadable to third parties that happen to gain access to your accounts.

However, this still leaves sensitive data that lives unprotected on other services, like Hangouts and Drive. Yes, there are alternatives, but none are ideal in this scenario. You could deploy your own, in-house [secure videoconferencing](/secure-engineering/appsec/self-hosted-video-chat-with-tuber/) or consider adopting [tarsnap](https://www.tarsnap.com/) but the inconvenience is still too great. This problem is still waiting for a solution in Google Apps.

## If You Have a Problem

By now, your Google Apps domain should be less vulnerable. So, what happens if you discover one of your users has been hacked? Google has you covered here. Review the “[Administrator security checklist](https://support.google.com/a/answer/2984349)” if you think you have a problem. Their step-by-step guide is nearly everything you need to get started responding to a security incident.

## Feedback

I hope that you have found this guide useful. What do you use to help secure your Google Apps? Are there features on your wishlist for Google Apps that I missed? Did I miss something?

UPDATE 1:

GCHQ released a [guide for securing Google Apps](https://www.gov.uk/government/publications/google-apps-for-work-security-guidance) in November, 2015.
