---
title: "Start using the Secure Enclave Crypto API"
description: "tl;dr – Tidas is now open source. Let us know if your company wants help trying it out. When Apple quietly released the Secure Enclave Crypto API in iOS 9 (kSecAttrTokenIDSecureEnclave), it allowed developers to liberate their users from the annoyance of strong passwords or OAuth."
type: news
location: cryptography/applied
alsoIn: [secure-engineering/appsec, systems, company]
authors: ["Dan Guido"]
date: 2016-06-28
image: ../../assets/og/start-using-the-secure-enclave-crypto-api.png
featured: false
---

tl;dr – [Tidas](https://github.com/tidas) is now open source. Let us know if your company wants help trying it out.

When Apple quietly released the Secure Enclave Crypto API in iOS 9 (`kSecAttrTokenIDSecureEnclave`), it allowed developers to liberate their users from the annoyance of strong passwords or OAuth.

That is, if the developers could make do without documentation.

The required attribute was entirely undocumented. The key format was incompatible with OpenSSL. Apple didn’t even say what cipher suite was used (it’s [secp256r1](https://www.ietf.org/rfc/rfc5480.txt)). It was totally unusable in its original state. The app-developer community was at a [loss](https://forums.developer.apple.com/thread/8030).

## We filled the gap

We approached this as a reverse-engineering challenge. Ryan Stortz applied his considerable skill and our collective knowledge of the iOS platform to figure out how to use this new API.

Once Ryan finished a working set of tools to harness the Secure Enclave, we took the next step. We released a service based on this feature: [Tidas](/company/tidas-a-new-service-for-building-password-less-apps/).

When your app is installed on a new device, the Tidas SDK generates a unique encryption key identifying the user and registers it with the Tidas web service. This key is stored on the client device in the Secure Enclave and is protected by Touch ID, requiring the user to use their fingerprint to unlock it. Client sign-in generates a digitally-signed session token that your backend can pass to the Tidas web service to verify the user’s identity. The entire authentication process is handled by our easy-to-use SDK and avoids transmitting users’ sensitive data. They retain their privacy. You minimize your liability.

![Diagram of the Tidas Login message structure, showing header, message, and timestamp fields wrapped in a SHA1 hash and an EC P-256 signature layer](../../assets/posts/start-using-the-secure-enclave-crypto-api/20479589068c74148e5cd939fab7e885-hu-50bfb743b7df497e.webp)

David Schuetz, at NCC Group, assessed Tidas’s protocol in this tidy [write-up](http://www.darthnull.org/2016/02/10/tidas-auth). David’s graphic on the right accurately describes the Tidas wire protocol.

Tidas’s authentication protocol, combined with secure key storage in the Secure Enclave, provides strong security assurances and prevents attacks like phishing and replays. It significantly lowers the bar to adopting token-only authentication in a mobile-first development environment.

We saw enormous potential for security by enabling applications to use private keys that are safely stored outside of iOS and away from any potential malware, like easily [unlocking your computer](http://www.macrumors.com/2016/05/19/os-x-10-12-unlock-mac-with-iphone/) with a press of TouchID, stronger password managers, and more trustworthy mobile payments.

We thought the benefits were clear, so we put together a website and released this product to the internet.

## Today, Tidas becomes open source

Since its February release, Tidas has raised a lot of eyebrows. The WSJ wrote an [article](http://www.wsj.com/articles/tech-firms-push-toward-a-future-without-passwords-1454977631) about it. We spoke with a dozen different banks that wanted Tidas for its device-binding properties and potential reduction to fraud. Meanwhile, we courted mobile app developers directly for trial runs.

Months later, none of this potential has resulted in clients.

Authentication routines are the gateway to your application. The developers we spoke with were unwilling to modify them in the slightest if it risked locking out honest paying customers.

Banks liked the technology, but none would consider purchasing a point solution for a single device (iOS).

So, Tidas becomes open source today. All its code is available at [https://github.com/tidas](https://github.com/tidas). If you want to try using the Secure Enclave on your own, check out our DIY toolkit: [https://github.com/trailofbits/SecureEnclaveCrypto](https://github.com/trailofbits/SecureEnclaveCrypto). It resolves all the Apple problems we mentioned above by providing an easy-to-use wrapper around the Secure Enclave API. Integration with your app could not be easier.

If your company is interested in trying it out and wants help, [contact us](mailto:info@trailofbits.com).
