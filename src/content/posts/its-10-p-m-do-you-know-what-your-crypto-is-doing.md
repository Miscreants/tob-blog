---
title: "Build a cryptographic inventory with Cryptogrep"
description: "Today we’re releasing Cryptogrep, a static analysis tool that finds and inventories cryptographic use across an entire codebase."
type: release
location: cryptography/post-quantum
alsoIn: [tools, cryptography/applied]
authors: ["Fredrik Dahlgren"]
date: 2026-12-23
image: ../../assets/og/its-10-p-m-do-you-know-what-your-crypto-is-doing.jpg
featured: false
---

Before you can migrate to post-quantum cryptography, you need to know which cryptographic algorithms your code uses. Today we’re releasing [Cryptogrep](https://github.com/trailofbits/cryptogrep), a static analysis tool that finds and inventories cryptographic use across an entire codebase. It lets you identify use of 256-bit elliptic curve cryptography or non-post-quantum cryptography and builds a CycloneDX inventory for your codebase. Cryptogrep supports 26 libraries across nine languages, including Go, Java, Kotlin, JavaScript, TypeScript, Python, Swift, C, and C++.

![It’s 10 p.m. Do you know what your crypto is doing?](../../assets/posts/its-10-p-m-do-you-know-what-your-crypto-is-doing/10pmcrypto.png)

## Answering the call to accelerate post-quantum migration

On December 2, the NSA released [new guidance](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) urging US companies to accelerate their transition to post-quantum cryptography. On December 5, OpenAI and Anthropic released a [joint statement](https://www.anthropic.com/news/joint-statement-cryptography) confirming that both labs had independently identified previously unknown weaknesses in cryptographic algorithms used to secure the internet. Together, they urged developers to migrate to post-quantum primitives that do not share these weaknesses. However, migrating to quantum-safe alternatives is a multi-step process and requires an up-to-date inventory of the cryptographic code running in your systems. Reviewing internal codebases for cryptographic use is time-consuming and error-prone, and determining which algorithms are vulnerable to quantum attackers requires domain-specific expertise.

## Why we made Cryptogrep

We built Cryptogrep to expedite this work. Cryptogrep searches an entire codebase for calls to known cryptographic libraries and accesses to cryptographic variables like keys and domain parameters. It records these and outputs the results to stdout as a report. You can also produce the inventory as JSON (which can be passed to downstream tools and agents), SARIF (for use with GitHub code scanning), or a [CycloneDX](https://cyclonedx.org/) cryptographic bill of materials (CBOM), which represents a point-in-time inventory of all cryptography used in the codebase.

Here is an example of running Cryptogrep to find instances of ChaCha20 and XChaCha20 in the Go implementation of the WireGuard VPN. Cryptogrep attempts to classify each cryptographic use by its algorithm (e.g., AES-256, SHA-256, or ChaCha20-Poly1305) and operation (e.g., encrypt, decrypt, sign, or verify), and also displays the corresponding key size when this is known.

![Cryptogrep finding uses of ChaCha20 and XChaCha20 in the Go implementation of the WireGuard VPN](../../assets/posts/its-10-p-m-do-you-know-what-your-crypto-is-doing/10pmcrypto_figure1.png)

*Figure 1: Cryptogrep finding uses of ChaCha20 and XChaCha20 in the Go implementation of the WireGuard VPN*

We can also use Cryptogrep to identify uses of non-post-quantum secure algorithms. WireGuard relies on the X25519 key exchange, which is not post-quantum secure. This is correctly flagged by the [`quantum-vulnerable`](https://github.com/trailofbits/cryptogrep/blob/e68287dd6124a3b94d0c6790c564bccd3c1679f4/policies/quantum-vulnerable.json) policy, which ships with Cryptogrep.

![quantum-vulnerable flags use of a non-post-quantum-secure algorithm](../../assets/posts/its-10-p-m-do-you-know-what-your-crypto-is-doing/10pmcrypto_figure2.png)

*Figure 2: `quantum-vulnerable` flags use of a non-post-quantum-secure algorithm*

Cryptographic uses where the underlying algorithm is unknown are flagged separately to ensure nothing is missed.

## 26 libraries, nine languages, and counting

Since Cryptogrep recognizes calls, types, and constants defined by commonly used cryptographic libraries, it only works with libraries that have already been cataloged. Today, the tool supports 26 libraries across nine different languages, including the following:

- **Go:** `crypto`, `x/crypto`, and Tink

- **Java and Kotlin:** JDK (`java.security`, `javax.crypto`, `javax.net.ssl`), Bouncy Castle (including Spongy Castle), Android (Keystore, biometrics, TLS), AndroidX Security, and AndroidX Biometric

- **JavaScript and TypeScript:** Node.js (`crypto`, `tls`), Web Crypto (`crypto.subtle`), jsonwebtoken, and jose

- **Python:** the standard library (`hashlib`, `hmac`, `secrets`, `ssl`), cryptography, and `bcrypt`

- **Swift:** CryptoKit (also swift-crypto’s `Crypto`), Security, CommonCrypto, and CryptoExtras

- **C and C++:** OpenSSL, macOS/iOS CommonCrypto, Security, libsodium, Mbed TLS (including PSA Crypto), Windows CNG, and Windows CryptoAPI

We’re planning to extend support for additional languages and libraries over the coming weeks and months.

## Build your cryptographic inventory

Please download [Cryptogrep](https://github.com/trailofbits/cryptogrep), run it on your code, and tell us if it’s useful\! If there is a library or language you use that is missing from the list of supported targets above, please open an issue on the Cryptogrep repository.
