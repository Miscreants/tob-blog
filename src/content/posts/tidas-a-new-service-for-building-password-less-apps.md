---
title: "Tidas: a new service for building password-less apps"
description: "For most mobile app developers, password management has as much appeal as a visit to the dentist. You do it because you have to, but it is annoying and easy to screw up, even when using standard libraries or protocols like OAUTH. Your users feel the same way."
type: news
location: company
alsoIn: [secure-engineering/appsec, systems]
authors: ["Dan Guido"]
date: 2016-02-09
image: ../../assets/og/tidas-a-new-service-for-building-password-less-apps.png
featured: false
---

For most mobile app developers, password management has as much appeal as a visit to the dentist. You do it because you have to, but it is annoying and easy to screw up, even when using standard libraries or protocols like [OAUTH](http://www.oauthsecurity.com/).

Your users feel the same way. Even if they know to use strong passwords and avoid reusing them, mobile devices make this difficult. Typing a strong `p@4sw0r%d` on a tiny keyboard is a hassle.

Today, we’ve got some good news for app developers. We’re releasing a simple SDK drop-in for iOS apps called [Tidas](https://www.passwordlessapps.com/). This SDK allows you to completely replace passwords with a simple touch to log into an app. It relies on strong encryption built into iOS to validate the user’s identity without the need to transmit any private information outside of the device.

[](https://www.passwordlessapps.com)

[![Tidas: Make passwords obsolete](../../assets/posts/tidas-a-new-service-for-building-password-less-apps/572531763001cf9532a5430be859a9bb-hu-d567da024f210132.webp)](https://www.passwordlessapps.com)

*Tidas: Make passwords obsolete*

When your app is installed on a new device, the Tidas SDK generates a unique encryption key identifying the user and registers it with the Tidas backend. This key is stored on the device in the iOS [Secure Enclave](https://support.apple.com/en-us/HT204587) chip and is protected by Touch ID, requiring the user to use their fingerprint to sign into the app. Signing in generates a digitally signed session token that your backend can pass to the Tidas backend to verify the user’s identity. The entire authentication process is handled by the SDK and does not require you to touch any of the user’s sensitive data.

[Start a free trial to see our source code](https://www.passwordlessapps.com/)

## Preserve user privacy and minimize your liability

Tidas is built by Trail of Bits, a security research company dedicated to advancing Internet security. From the ground up, we have designed Tidas to be safe even in the worst case scenario. If the Tidas backend or your servers were breached tomorrow, the attackers would gain nothing: they would find no passwords and no personally identifying information.

That’s because Tidas doesn’t store any sensitive data outside the mobile device. A user’s encryption keys never leave their device’s Secure Enclave chip and cannot be compromised even if the app, the device or the server are hacked.

Tidas doesn’t collect or have any access to the user’s fingerprints either. That’s Touch ID’s job: it collects users’ fingerprints for authentication and stores them in the Secure Enclave, so they remain completely opaque to Tidas. By design, Tidas protects user’s privacy, and you never have to worry about how to handle their login credentials.

## Free access until March 31, 2016

Tidas is free until March 31st. There’s no billing, and no usage limits. Just sign up to gain unfettered access to Tidas’s API. We’ll also provide all the [Ruby middleware](https://github.com/tidas/tidas-middleware-ruby) and Objective-C client libraries you need.

Go to [passwordlessapps.com](https://www.passwordlessapps.com/) now and download the Tidas SDK now!

Read more about the fast-approaching death of the password in the [Wall St Journal](http://www.wsj.com/articles/tech-firms-push-toward-a-future-without-passwords-1454977631) and our [press release about Tidas](http://www.prnewswire.com/news-releases/passwords-are-so-ios8-300217203.html) this morning.
