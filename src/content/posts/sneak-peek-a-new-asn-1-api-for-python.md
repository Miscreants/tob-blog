---
title: "Sneak peek: A new ASN.1 API for Python"
description: "We're working on integrating an ASN.1 API into PyCA Cryptography, built on top of the same Rust ASN.1 implementation already used by Cryptography's X.509 APIs."
type: post
location: cryptography/applied
alsoIn: [secure-engineering/appsec]
authors: ["William Woodruff"]
date: 2025-04-18
image: ../../assets/og/sneak-peek-a-new-asn-1-api-for-python.jpg
featured: false
---

If you’ve ever worked with cryptography, PKI schemes, or low-level networking in Python, you’ve likely encountered [ASN.1](https://en.wikipedia.org/wiki/ASN.1). ASN.1 undergirds every TLS handshake (via [X.509](https://en.wikipedia.org/wiki/X.509) path validation), provides the serialization layer for core internet protocols like [LDAP](https://en.wikipedia.org/wiki/Lightweight_Directory_Access_Protocol), [SNMP](https://en.wikipedia.org/wiki/Simple_Network_Management_Protocol), and [3GPP](https://www.3gpp.org/), and generally operates as the *lingua franca* of cryptographic primitive and protocol representation.

ASN.1’s critical role is complemented by a colorful security history: implementations of ASN.1’s encoding rules have historically been a rich source of [memory corruption and denial-of-service vulnerabilities](https://cve.mitre.org/cgi-bin/cvekey.cgi?keyword=asn.1). Similarly, ASN.1’s presence at the lowest layers of the internet’s protocols makes performance and a lack of [parser differentials](https://langsec.org/) a critical requirement.

Python has multiple excellent ASN.1 implementations (like [pyasn1](https://pypi.org/project/pyasn1/), [asn1](https://pypi.org/project/asn1/), and [asn1tools](https://pypi.org/project/asn1tools/)), but these generally fall into the latter category: being written purely in Python makes performance a concern, and integration into a stack where other ASN.1 parsers are used (e.g., at the X.509 layer) introduces a differential risk.

We’re changing that: with the help of funding from [Alpha-Omega](https://alpha-omega.dev/), we’re building an ASN.1 API for [PyCA Cryptography](https://cryptography.io/) that addresses three key shortcomings in the Python ecosystem today:

1.  **Performance**: This new API will use a [pure Rust ASN.1 parser](https://github.com/alex/rust-asn1), giving us close-to-native parsing performance.
2.  **Differential reduction**: The parser mentioned above is already used by [PyCA Cryptography](https://cryptography.io/) for its X.509 APIs. This will reduce the need for “mix and match” approaches to ASN.1 parsing, which in turn drive differential vulnerabilities.
3.  **Modernization**: The new API will expose a declarative [`dataclasses`](https://docs.python.org/3/library/dataclasses.html) style interface replete with type hints, making it familiar, idiomatic, and compatible with type checkers.

For example, an ASN.1 definition like this:

```asn
Doohickies ::= SEQUENCE {
    tschotchkes       OCTET STRING,
    baubles           INTEGER,
    knickknacks       UTF8String,
    whatchamacallits  SEQUENCE OF OBJECT IDENTIFIER,
    gizmos            SET OF GeneralizedTime OPTIONAL
}
```

…will correspond to the following Python code:

```python
from datetime import datetime

from cryptography.hazmat import asn1

@asn1.sequence
class Doohickies:
    tschotchkes: bytes
    baubles: int
    knickknacks: str
    whatchamacallits: list[asn1.ObjectIdentifier]
    gizmos: set[datetime] | None

doohickies = Doohickies.from_der(b"...")
print(doohickies.tschotchkes)
doohickies.to_der() # b"..."
```

This work is a logical continuation of our previous work on [X.509 path validation](/cryptography/applied/we-build-x-509-chains-so-you-dont-have-to/), as funded by the [Sovereign Tech Fund](https://www.sovereign.tech/programs/fund). It reflects our ongoing commitment to improving the Python ecosystem, particularly in the areas of cryptography and supply chain security.

Please [get in touch](mailto:ecosystem@trailofbits.com) if you’re interested in learning more, or funding similar work!

## Some quick background on ASN.1

[ASN.1](https://en.wikipedia.org/wiki/ASN.1), or Abstract Syntax Notation One, is an *interface description language* (IDL). That’s a fancy way of saying that it’s a syntax for describing data structures in a language- and platform-agnostic manner.

Confusingly, ASN.1 is **not itself** a serialization format. Instead, it defines *encoding rules*, which in turn define serialization and deserialization of ASN.1 structures in different settings. In practice, ASN.1 is synonymous[^1] with the [Distinguished Encoding Rules](https://en.wikipedia.org/wiki/X.690#DER_encoding), or DER.

![A helpful visual explanation of ASN.1’s different encoding rules](../../assets/posts/sneak-peek-a-new-asn-1-api-for-python/encoding-rules-hu-370cd6e1bb58a8d9.webp)

*Figure 1: A helpful visual explanation of ASN.1's different encoding rules*

We’ll treat “ASN.1” and “DER” as interchangeable for the purposes of this post. Instead of delving too deeply into the intricacies of both ([Let’s Encrypt covers them excellently](https://letsencrypt.org/docs/a-warm-welcome-to-asn1-and-der/)), we’ll focus on the properties of DER that have kept it relevant for decades:

-   **DER is a *canonical* encoding:** There’s only one way to encode a given ASN.1 structure in DER. In other words, the encoding of an ASN.1 structure in DER is deterministic and can be round-tripped while preserving bit-for-bit equality.
    
-   **DER is *relatively compact*:** DER defines a binary format and, as a consequence of being canonical, forbids non-minimal encodings of integers, booleans, and times.
    
-   **DER is a *self-describing* and *self-delimiting* encoding:** A given DER message can be fully and soundly parsed without prior reference to a schema or format description beyond the encoding rules of DER themselves.
    
    These properties lend themselves naturally to what web developers would call “progressive enhancement”: an application that consumes DER can decode the specific structures it cares about while skipping the ones it doesn’t, decoding only their length in order to jump ahead to the next one.
    
-   **DER supports *arbitrary-precision integers*:** The `INTEGER` type in DER is functionally unconstrained in size, which makes it suitable for representing the kinds of large numbers that regularly appear in cryptographic settings (e.g., primes).
    

Put together, these properties make DER very popular in cryptographic, networking, and telecommunications settings.

More precisely, it’s very popular in the guts of each of these settings: ASN.1 is used to represent the X.509 certificates that secure the world’s TLS traffic, is widely used with [PEM-encoded](https://en.wikipedia.org/wiki/Privacy-Enhanced_Mail#PEM_encoding) formats, and provides the description and serialization for much of the internet’s lower protocol layers.

## Motivating an ASN.1 library for Python

You might reasonably ask: why does Python need this?

After all, most Python developers aren’t touching ASN.1 on a daily basis, and those that do are mostly doing so in predefined ways (such as X.509 certificates). Why does the ecosystem need *generic* support for ASN.1?

The answer to this is that, for better or worse, there are *many* situations in which Python developers need to do ASN.1 encoding and decoding outside of the “standard” shapes of X.509 and other well-known formats and protocols.

This can be seen in the [Sigstore](https://sigstore.dev/) ecosystem: Sigstore is *primarily* an ordinary [RFC 5280](https://datatracker.ietf.org/doc/html/rfc5280)–style PKI, but it also includes some custom [X.509 extensions](https://datatracker.ietf.org/doc/html/rfc5280#section-4.2) for its own purposes. For example, an excerpt of a [Sigstore log entry](https://search.sigstore.dev/?logIndex=147137139) shows the following extensions:

```plaintext
OIDC Issuer: https://token.actions.githubusercontent.com
Runner Environment: github-hosted
Source Repository URI: https://github.com/pypa/sampleproject
Source Repository Ref: refs/heads/main
Source Repository Owner URI: https://github.com/pypa
```

If we want to consume these from Python (e.g., for the purposes of verifying a Sigstore certificate against a policy), we need to extract them:

```python
from cryptography import x509

raw_cert = b"""
-----BEGIN CERTIFICATE-----
MIIGoTCCBiigAwIBAgITFai+PDKak1xA1HLq0mskqhDV5zAKBggqhkjOPQQDAzA3
MRUwEwYDVQQKEwxzaWdzdG9yZS5kZXYxHjAcBgNVBAMTFXNpZ3N0b3JlLWludGVy
bWVkaWF0ZTAeFw0yNDExMDYyMjM3MDdaFw0yNDExMDYyMjQ3MDdaMAAwWTATBgcq
hkjOPQIBBggqhkjOPQMBBwNCAARbx1Fse2Ln00On5aFaL+lHNGFYLaqeKDduplZD
PJS+w2PjYfNPL0g/n4sDWEQFZfyIExEWKulZ2GKNzAc0+SmUo4IFSDCCBUQwDgYD
VR0PAQH/BAQDAgeAMBMGA1UdJQQMMAoGCCsGAQUFBwMDMB0GA1UdDgQWBBT/uSEI
XmQzuRkppWXrTKVkfZFJbzAfBgNVHSMEGDAWgBTf0+nPViQRlvmo2OkoVaLGLhhk
PzBhBgNVHREBAf8EVzBVhlNodHRwczovL2dpdGh1Yi5jb20vcHlwYS9zYW1wbGVw
cm9qZWN0Ly5naXRodWIvd29ya2Zsb3dzL3JlbGVhc2UueW1sQHJlZnMvaGVhZHMv
bWFpbjA5BgorBgEEAYO/MAEBBCtodHRwczovL3Rva2VuLmFjdGlvbnMuZ2l0aHVi
dXNlcmNvbnRlbnQuY29tMBIGCisGAQQBg78wAQIEBHB1c2gwNgYKKwYBBAGDvzAB
AwQoNjIxZTQ5NzRjYTI1Y2U1MzE3NzNkZWY1ODZiYTNlZDhlNzM2YjNmYzAVBgor
BgEEAYO/MAEEBAdSZWxlYXNlMCAGCisGAQQBg78wAQUEEnB5cGEvc2FtcGxlcHJv
amVjdDAdBgorBgEEAYO/MAEGBA9yZWZzL2hlYWRzL21haW4wOwYKKwYBBAGDvzAB
CAQtDCtodHRwczovL3Rva2VuLmFjdGlvbnMuZ2l0aHVidXNlcmNvbnRlbnQuY29t
MGMGCisGAQQBg78wAQkEVQxTaHR0cHM6Ly9naXRodWIuY29tL3B5cGEvc2FtcGxl
cHJvamVjdC8uZ2l0aHViL3dvcmtmbG93cy9yZWxlYXNlLnltbEByZWZzL2hlYWRz
L21haW4wOAYKKwYBBAGDvzABCgQqDCg2MjFlNDk3NGNhMjVjZTUzMTc3M2RlZjU4
NmJhM2VkOGU3MzZiM2ZjMB0GCisGAQQBg78wAQsEDwwNZ2l0aHViLWhvc3RlZDA1
BgorBgEEAYO/MAEMBCcMJWh0dHBzOi8vZ2l0aHViLmNvbS9weXBhL3NhbXBsZXBy
b2plY3QwOAYKKwYBBAGDvzABDQQqDCg2MjFlNDk3NGNhMjVjZTUzMTc3M2RlZjU4
NmJhM2VkOGU3MzZiM2ZjMB8GCisGAQQBg78wAQ4EEQwPcmVmcy9oZWFkcy9tYWlu
MBgGCisGAQQBg78wAQ8ECgwIMTQ4OTk1OTYwJwYKKwYBBAGDvzABEAQZDBdodHRw
czovL2dpdGh1Yi5jb20vcHlwYTAWBgorBgEEAYO/MAERBAgMBjY0NzAyNTBjBgor
BgEEAYO/MAESBFUMU2h0dHBzOi8vZ2l0aHViLmNvbS9weXBhL3NhbXBsZXByb2pl
Y3QvLmdpdGh1Yi93b3JrZmxvd3MvcmVsZWFzZS55bWxAcmVmcy9oZWFkcy9tYWlu
MDgGCisGAQQBg78wARMEKgwoNjIxZTQ5NzRjYTI1Y2U1MzE3NzNkZWY1ODZiYTNl
ZDhlNzM2YjNmYzAUBgorBgEEAYO/MAEUBAYMBHB1c2gwWQYKKwYBBAGDvzABFQRL
DElodHRwczovL2dpdGh1Yi5jb20vcHlwYS9zYW1wbGVwcm9qZWN0L2FjdGlvbnMv
cnVucy8xMTcxMzAzODk4MS9hdHRlbXB0cy8xMBYGCisGAQQBg78wARYECAwGcHVi
bGljMIGKBgorBgEEAdZ5AgQCBHwEegB4AHYA3T0wasbHETJjGR4cmWc3AqJKXrje
PK3/h4pygC8p7o4AAAGTA5/X5AAABAMARzBFAiA6nYK0GxqVzJutrjrYA1bAIKHU
jGrsHMLrOJTTEUiERAIhAJZotATnSwlKt7C3Zwhx3fcSrhGfOakTlM2w+8qmltcj
MAoGCCqGSM49BAMDA2cAMGQCMB+ilsPgy4ynUG9GtqDEBqW8+ZqjX6LpuxQqjCr7
s4ytyt2ppFdgjrGrG1DY4nSZtQIwblrgq9t9izAMTkJeqhQBs2OUiyIJZipceD5v
AAE/Nfgd/9uK0MZAHFsLgalqOBl8
-----END CERTIFICATE-----
"""

cert = x509.load_pem_x509_certificate(raw_cert)

# 1.3.6.1.4.1.57264.1.16 corresponds to Source Repository Owner URI above
ext = cert.extensions.get_extension_for_oid(x509.ObjectIdentifier("1.3.6.1.4.1.57264.1.16")).value

ext.value # => b'\x0c\x17https://github.com/pypa'
```

As we can see, the X.509 extension’s value is *itself* DER encoded, and PyCA Cryptography’s APIs (rightfully) leave it up to us to interpret it[^2].

So, we need *some* kind of DER parser. Luckily, Python is a mature ecosystem, and we can avail ourselves of [`pyasn1`](https://pypi.org/project/pyasn1/):

```python
from pyasn1.codec.der.decoder import decode
from pyasn1.type.char import UTF8String

ext_value = decode(ext.value, UTF8String)[0].decode()

ext_value # => 'https://github.com/pypa'
```

Now we have our inner extension value, and we can get on with our lives.

## But why a *new* library?

But wait: if we have [`pyasn1`](https://pypi.org/project/pyasn1/), why do we need a *new* ASN.1 library?

The answer to this is threefold, and is *not* a knock against [`pyasn1`](https://pypi.org/project/pyasn1/) (which is an excellent library that performs its role admirably):

1.  **Performance**: Python is not a fast language, and [`pyasn1`](https://pypi.org/project/pyasn1/) is written in pure Python. The Python ecosystem has historically compensated for that by putting performance-sensitive code in native extensions: at first C, but now increasingly Rust. By leveraging [`rust-asn1`](https://github.com/alex/rust-asn1), we can approach the performance of native code without leaving the comforts of Python.
    
2.  **Differential reduction**: The ASN.1 ecosystem is notoriously heterogenous, and implementations of ASN.1 vary widely in their conformance to the strict requirements of DER.
    
    In particular, many implementations have found it tempting to apply [Postel’s Law](https://en.wikipedia.org/wiki/Robustness_principle) to the parsing of incoming “DER” data, allowing improperly canonicalized or outright malformed data so long as the user’s intent can be inferred. This has had a [deleterious effect](https://alexgaynor.net/2025/mar/25/postels-law-and-the-three-ring-circus/) on both protocol evolution and security: protocols struggle to evolve under the pressure of unspecified behavior, and [parser differentials](https://langsec.org/) are a [consistent source](https://github.blog/security/sign-in-as-anyone-bypassing-saml-sso-authentication-with-parser-differentials/) of major security incidents.
    
    For this reason, reducing the number of independent parsers for a single format in a given codebase is generally a sound engineering choice. PyCA Cryptography is already built up around [`rust-asn1`](https://github.com/alex/rust-asn1), so it makes sense to use the exact same parsing routines in a new ASN.1 library.
    
3.  **Modernization**: [`dataclasses`](https://docs.python.org/3/library/dataclasses.html) and `dataclass`\-style declarative APIs have taken the Python ecosystem by storm, and for good reason: they’re uniform, integrate cleanly with type checkers[^3], and define types as *code* rather than as *data*.
    
    [`pyasn1`](https://pypi.org/project/pyasn1/) has a fantastic declarative API, but that API predates the dataclass concept and therefore needs to mix code and data to define its types. Modernizing this API would be at least as difficult (in our estimation) as creating a new one from [`rust-asn1`](https://github.com/alex/rust-asn1) but without the performance and differential reduction benefits.
    

## Stay tuned for more

This is just a sneak peek; watch this space for updates!

We’re still early in the development process for this work; our plan is as follows:

-   Build an initial version with support for `@asn1.sequence` and `@asn1.enum` as the main decorators, along with support for ASN.1’s basic types and modifiers (e.g., `OPTIONAL`, `DEFAULT`, `IMPLICIT`, and `EXPLICIT`).
-   Integrate this version into PyCA Cryptography, tentatively as `cryptography.asn1` or `cryptography.hazmat.asn1` or similar, then work on deduplicating types where possible. For example, the `cryptography.x509.ObjectIdentifier` type is already present and should be shared or reused across both APIs.
-   Get it released with a major version of PyCA Cryptography!

We’d like to thank [Alpha-Omega](https://alpha-omega.dev/) for funding this work, as well as the [PyCA Cryptography](https://cryptography.io/) maintainers for their support and design review.

[^1]: ASN.1 is also unfortunately widely used with the [Basic Encoding Rules](https://en.wikipedia.org/wiki/X.690#BER_encoding), or BER. Unlike DER, BER is not a canonical encoding and has historically been a source of memory corruption and interoperability issues in PKI ecosystems.
[^2]: The reason for this is subtle: X.509 itself says that an extension’s value is just an `OCTET STRING` (i.e., raw bytes), while RFC 5280 says that the `OCTET STRING` should itself contain the DER encoding of an ASN.1 value corresponding to the extension’s OID. See [RFC 5280 4.1](https://datatracker.ietf.org/doc/html/rfc5280#section-4.1) for the exact language.
[^3]: Thanks in no small part due to [`@typing.dataclass_transform`](https://docs.python.org/3/library/typing.html#typing.dataclass_transform), as introduced in [PEP 681](https://peps.python.org/pep-0681/).
