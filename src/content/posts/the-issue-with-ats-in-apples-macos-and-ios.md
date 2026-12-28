---
title: "The issue with ATS in Apple’s macOS and iOS"
description: "Trail of Bits is publicly disclosing a vulnerability (CVE-2023-38596) that affects iOS, iPadOS, and tvOS before version 17, macOS before version 14, and watchOS before version 10. The flaw resides in Apple’s App Transport Security (ATS) protocol handling."
type: post
location: vulnerabilities/disclosures
alsoIn: []
authors: ["Will Brattain"]
date: 2023-10-30
image: ../../assets/og/the-issue-with-ats-in-apples-macos-and-ios.jpg
featured: false
---

Trail of Bits is publicly disclosing a vulnerability ([CVE-2023-38596](https://nvd.nist.gov/vuln/detail/CVE-2023-38596)) that affects iOS, iPadOS, and tvOS before version 17, macOS before version 14, and watchOS before version 10. The flaw resides in Apple’s App Transport Security (ATS) protocol handling. We discovered that Apple’s ATS fails to require the encryption of connections to IP addresses and \*.local hostnames, which can leave applications vulnerable to information disclosure vulnerabilities and machine-in-the-middle (MitM) attacks.

*Note: Apple published an [advisory](https://support.apple.com/en-us/HT213938) on September 18, 2023 confirming that [CVE-2023-38596](https://nvd.nist.gov/vuln/detail/CVE-2023-38596) had been fixed.*

## Background

ATS is a network security feature enabled by default in applications linked against iOS 9+ and macOS 10.11+ software development kits (SDK). ATS requires the use of the Transport Layer Security (TLS) protocol for network connections made by an application. Before iOS version 10 and macOS version 10.12, ATS disallowed connections to .local domains and IP addresses by default but allowed for the configuration of exceptions. As of iOS version 10 and macOS version 10.12, connections to .local domains and IP addresses are allowed by default.

## Proof of concept

We created a simple app protected by ATS that POSTs to a user-specified URL. The following table summarizes the tests we performed. Notably, to demonstrate the flaw in ATS’s protocol handing, we submitted POST requests to an unencrypted IP address and \*.local domain and observed that the requests succeeded when they should not have, as shown in figure 1.

*Note: The URL with the IP address ([http://174.138.48.47/](http://174.138.48.47/)) and local domain ([http://ats-poc.local](http://ats-poc.local)) both map to [http://ie.gy/](http://ie.gy/).*

![Table comparing actual and expected results for POST requests to https://ie.gy/, http://ie.gy/, http://174.138.48.47/, and http://ats-poc.local, showing that requests to the IP address and local domain unexpectedly succeed](../../assets/posts/the-issue-with-ats-in-apples-macos-and-ios/4b798949d7b652f2c3c94351863fe813-hu-e5712ed48207070f.webp)

![Two iOS screenshots showing success dialogs for POST requests sent to an unencrypted IP address (left) and \*.local domain (right)](../../assets/posts/the-issue-with-ats-in-apples-macos-and-ios/ce2b508d5b85d414a83bd2cbfa764b4d-hu-18634bc7b2b08c32.webp)

*Figure 1: We submitted POST requests to an unencrypted IP address (left) and \*.local domain (right). Both requests succeeded.*

This behavior demonstrates that ATS requirements are not enforced on requests to .local domains and IP addresses. Thus, network connections established by iOS and macOS apps through the [URL Loading System](https://developer.apple.com/documentation/foundation/url_loading_system) may be susceptible to information disclosure vulnerabilities and MitM attacks—both of which pose a risk to the confidentiality and integrity of transmitted data.

## An exploit scenario

An app is designed to securely transfer data to WebDAV servers. The app relies on [ATS](https://developer.apple.com/documentation/bundleresources/information_property_list/nsapptransportsecurity) to ensure that traffic to user-provided URLs (WebDAV servers) is protected using encryption. When a URL is added, the app makes a request to it, and if ATS does not block the connection, it is assumed to be safe.

A user unwittingly adds a URL and specifies the IP address (e.g., [http://174.138.48.47/](http://174.138.48.47/)) on the form, which is allowed by ATS even if it’s not encrypted. The user then accesses the URL from an insecure network, such as a mall WiFi. Because the traffic is not encrypted, a malicious user who is able to capture the network traffic is able to access all data sent to the server, including basic auth credentials, which in turn enable the attacker to recover all sensitive data stored on the WebDAV server that is accessible to the compromised user.

## Check your apps

Now that Apple has forced encryption to .local and IP addresses, developers should check that their app continues to work if they rely on those addresses.

## Coordinated disclosure

As part of the disclosure process, we reported the vulnerabilities to Apple first. The timeline of disclosure is provided below:

-   October 21, 2022: Discovered ATS vulnerability.
-   November 3, 2022: Disclosed the vulnerability to Apple and communicated that we planned to publicly disclose on December 5.
-   November 14, 2022: Apple requested delay to February 2023; we requested details about why the delay was necessary.
-   November 16, 2022: Agreed to delay after Apple explained their internal testing and validation processes.
-   November 28, 2022: Requested a status update from Apple.
-   November 29, 2022: Apple confirmed that they were still investigating the vulnerability.
-   December 9, 2022: Apple confirmed and continued investigation.
-   January 31, 2023: Delayed release due to potential impact to apps/developers.
-   March 31, 2023: Requested a status update from Apple.
-   April 10, 2023: Apple indicated they were preparing an update regarding the remediation timeline.
-   April 18, 2023: Fix indicated that a fix would be ready for post-WWDC beta release.
-   September 18, 2023: Apple published an [advisory](https://support.apple.com/en-us/HT213938) confirming that [CVE-2023-38596](https://nvd.nist.gov/vuln/detail/CVE-2023-38596) had been fixed.
