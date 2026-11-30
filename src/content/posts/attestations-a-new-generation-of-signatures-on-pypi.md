---
title: "Attestations: A new generation of signatures on PyPI"
description: "For the past year, we've worked with the Python Package Index (PyPI) on a new security feature for the Python ecosystem: index-hosted digital attestations, as specified in PEP 740."
type: post
location: secure-engineering/supply-chain
alsoIn: [secure-engineering/appsec]
authors: ["William Woodruff"]
date: 2024-11-14
featured: false
---

For the past year, we’ve worked with the Python Package Index (PyPI) on a new security feature for the Python ecosystem: index-hosted digital attestations, as specified in [PEP 740](https://peps.python.org/pep-0740/).

These attestations improve on traditional PGP signatures (which [have been disabled on PyPI](https://blog.pypi.org/posts/2023-05-23-removing-pgp/)) by providing *key usability*, *index verifiability*, *cryptographic strength*, and *provenance* properties that bring us one step closer to *holistic*, cryptographically verifiable provenance for our software supply chains.

![GitHub Actions workflow snippet enabling attestations: true for pypa/gh-action-pypi-publish](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/0ab9cff513d5311416598bfdc6682eaf-hu-88006e430cb2e2c4.webp)

The good news: if you already publish packages to PyPI using [Trusted Publishing](https://docs.pypi.org/trusted-publishers/), ***you likely won’t have to change a single thing***: the [official PyPI publishing workflow](https://github.com/marketplace/actions/pypi-publish) has attestation support built right in, enabled by default as of [v1.11.0 and newer](https://github.com/pypa/gh-action-pypi-publish/releases/tag/v1.11.0). In other words, so long as you already use (or upgrade to) `pypa/gh-action-pypi-publish@v1.11.0` or newer and with a Trusted Publisher, your packages will get build provenance by default!

Enablement by default was a key design constraint of ours: we wanted an attestation feature that could integrate with existing publishing identities, sidestepping the challenges of key and identity management that recur in traditional digital signature designs. [Sigstore](https://www.sigstore.dev/) afforded itself as the solution to these challenges: its support for identity-based [keyless signing](https://docs.sigstore.dev/cosign/signing/overview/) provides the *publicly verifiable* link between PyPI’s support for Trusted Publishing and package provenance.

Check out the [official PyPI documentation](https://docs.pypi.org/attestations/) for practical information about how to create and use index-hosted attestations, and read on here for our technical summary of how these attestations work and where we see them going in the future!

Read the [official announcement on the PyPI blog](https://blog.pypi.org/posts/2024-11-14-pypi-now-supports-digital-attestations/) as well!

## Background: Trusted Publishing

Last year, [we worked](/secure-engineering/supply-chain/trusted-publishing-a-new-benchmark-for-packaging-security/) with [PyPI](https://pypi.org/) to design and implement [Trusted Publishing](https://docs.pypi.org/trusted-publishers/), a new, more convenient, and more secure way to upload packages to PyPI. Thanks to its usability wins, we’ve seen Trusted Publishing become a *huge* success over the intervening 18 months: over 19,000 individual projects have registered a Trusted Publisher, and those projects have collectively published almost half a million files to PyPI using Trusted Publishing:

![Dashboard showing 19,578 projects with Trusted Publishers, 15,693 projects published with Trusted Publishers, and 447k files published with Trusted Publishers](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/f121b36d7a615b7a69a0fe121c89c44c-hu-59d91d8fb79c885c.webp)

We have an entire separate [blog post on Trusted Publishing and PyPI](/secure-engineering/supply-chain/trusted-publishing-a-new-benchmark-for-packaging-security/), but to briefly summarize:

-   Trusted Publishing *removes the need for a manually configured and scoped API token*.
-   Projects declare approved Trusted Publisher (GitHub, GitLab, Google Cloud Build, ActiveState, etc.) identities that can upload new releases.
-   To ensure the *authenticity* of requests from those identities (i.e., the CI/CD workflows purporting to be them), Trusted Publishing uses *public key cryptography* via [OpenID Connect](https://openid.net/connect/) (OIDC).
-   The OIDC flow allows the Trusted Publisher to automatically obtain a PyPI API token without user intervention, reducing the opportunity for user errors like credential leaks and accidental over-scoping.
-   The resulting tokens issued via this OIDC flow are *short-lived* and *minimally-scoped*, reducing an attacker’s ability to hoard them for future use or pivot between different projects with a single credential.

Trusted Publishing’s success on PyPI has garnered interest from other ecosystems as well: [RubyGems implemented it](https://guides.rubygems.org/trusted-publishing/) just a few months later, and Rust’s crates.io [has an open RFC](https://github.com/rust-lang/rfcs/pull/3691) for it!

## From Trusted Publishing to Sigstore

Trusted Publishing connects PyPI-hosted projects to *cryptographically verifiable machine identities* (such as `release.yml @ github.com/example/example`) that handle publishing.

This is fantastic for eliminating manual API token flows, but it *also* gives us something *much more* fundamental: provenance!

In particular, in the context of a GitHub (or GitLab, etc.) packaging workflow, the machine identity found in an OIDC credential gives us something resembling “publish provenance”: a set of claims about repository and workflow state corresponding to the time at which a package was published to PyPI.

However, in the form of an OIDC credential, this provenance isn’t immediately valuable to external users:

-   PyPI can’t share the credential *itself*, since it’s fundamentally secret material. Even with appropriate controls (expiry and a fixed audience), there’s simply too much risk of PII disclosure and misbehaving JWT verifiers to risk disclosure for external (meaning non-PyPI) verification.
-   PyPI *could* disclose the claims within the credential, such as by publishing metadata to the effect of “project `sampleproject` was published by a GitHub workflow `pypi-publish.yml` that ran from `pypa/sampleproject`.” This would result in a model where downstream users are forced to trust that PyPI honestly serves those claims.

This is where [Sigstore](https://www.sigstore.dev/) comes in. We have *another* entire separate [blog post on Sigstore and how it works](/cryptography/applied/sigstore-code-signing-verification-software-supply-chain/), but the key part for our purpose is that Sigstore binds *short-lived signing keys to machine identities* via a free, publicly accessible, auditable certificate authority ([Fulcio](https://docs.sigstore.dev/certificate_authority/overview/)).

Fulcio accepts machine identities in the form of OIDC credentials, meaning that PyPI’s Trusted Publishing flow is *implicitly compatible* with Sigstore signing: all that the Trusted Publisher needs to do is submit a Certificate Signing Request to Fulcio with the OIDC credential and receive a signing certificate for subsequent use.

Fulcio will embed the appropriate claims from the OIDC credential into the public certificate, giving us a *publicly verifiable* source of provenance that doesn’t require disclosing the credential itself *or* unilaterally trusting PyPI to serve it correctly!

The steps involved in this can be a little hard to follow, so let’s visualize them. Here’s the “traditional” Trusted Publishing flow, before any involvement from Sigstore:

![Sequence diagram of the traditional Trusted Publishing flow between User, PyPI, and GitHub, ending in a twine upload](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/0390063b46a2ff61347896086f70f3dd-hu-122784ac9afa0851.webp)

*Trusted Publishing*

And then, with Sigstore in the loop:

![Sequence diagram of the Trusted Publishing flow with Sigstore added, showing GitHub obtaining an X.509 certificate from Sigstore and signing an attestation before the twine upload](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/8a8997986668d5ba8a6b8811985de630-hu-bbe8a8b9a2dd5d37.webp)

*Trusted Publishing, with Sigstore*

Observe that, while there’s one more entity in the flow (Sigstore), *nothing changes from the user’s perspective*: all that’s needed from them is their one-time Trusted Publisher configuration, which comes from the original flow.

## From Sigstore to attestations and provenance

Sigstore narrows the gap between Trusted Publishing and provenance by giving us a *public*, *verifiable* credential (in the form of an X.509 certificate) that binds an ephemeral key pair to a machine identity (such as a GitHub repository and workflow that publishes to PyPI).

However, there’s still one step left: the certificate issued by Sigstore is bound to the Trusted Publishing identity, but it doesn’t *itself* sign for the thing being *published* (i.e., the actual Python package distribution).

To cover the latter, we need to *use* our ephemeral key pair to sign over an **attestation** for our package distribution, cryptographically binding the distribution’s own identity (its name and digest) to its provenance (the GitHub repository or other source that actually produced it).

This is where [PEP 740](https://peps.python.org/pep-0740/) comes in. PEP 740 weds Sigstore and Trusted Publishing to the actual package distribution through a fixed attestation payload, itself defined within the confines of the [in-toto Attestation Framework](https://github.com/in-toto/attestation).

Here’s an example of an actual attestation, as generated for [`sigstore` v3.5.1](https://pypi.org/project/sigstore/3.5.1/):

![Example in-toto attestation JSON statement for sigstore-3.5.1.tar.gz, showing its subject digest and predicateType](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/991258317b38710eb4106e789437c32a-hu-c83cf511bfd5fe7f.webp)

These attestations then get signed by the private half of the ephemeral key pair, itself bound to the X.509 certificate, completing the full binding of *distribution identity* (filename and digest) to *provenance* (OIDC claims baked into the X.509 certificate) in a manner verifiable by PyPI itself (since the OIDC claims correspond to the Trusted Publisher identity registered by the user).

Of course, it isn’t enough to just generate attestations—these attestations also need to *be stored* so that users can verify them on their own! PEP 740 also defines this: distributions that are uploaded with attestations are given a `provenance` key in the [JSON simple API](https://packaging.python.org/en/latest/specifications/simple-repository-api/#simple-repository-api-json) and a corresponding `data-provenance` attribute in the [PEP 503](https://peps.python.org/pep-0503/) index.

![Terminal output of an HTTP request to the PyPI simple API showing the provenance URL for sigstore 3.5.1](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/abb494ce0e1f00edb0f90035846607cf-hu-ed0d8c4fadd29a06.webp)

These fields contain URLs that point to a [“provenance” object](https://peps.python.org/pep-0740/#provenance-objects), which is a rollup of one or more [attestation objects](https://peps.python.org/pep-0740/#attestation-objects) for each distribution, along with the Trusted Publisher identity that PyPI used to verify those attestations. We can poke through the guts of these to get back to our original payload, from above:

![Terminal output decoding a provenance object to reveal the underlying in-toto attestation statement for sigstore-3.5.1.tar.gz](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/d4a70b1d6f3e0c60b3d764d8bb25fabf-hu-8cba40dc770dc4c9.webp)

## Where does this leave us?

[As of October 29](https://github.com/pypa/gh-action-pypi-publish/releases/tag/v1.11.0), attestations are the default for anyone using Trusted Publishing via the [PyPA publishing action for GitHub](https://github.com/marketplace/actions/pypi-publish). That means roughly 20,000 packages can now attest to their provenance *by default*, with no changes needed. We expect that number to go up over time as well, as more projects (especially newer ones) default to Trusted Publishing as both the user-friendly and more secure alternative to manually configured API tokens.

The total number of packages producing attestations is just one perspective, however, and arguably an incomplete one: the value of a package’s attestations is correlated closely to that package’s “importance”—that is, the number of users or downstreams that depend on it. [PyPI doesn’t know a project’s dependencies](https://dustingram.com/articles/2018/03/05/why-pypi-doesnt-know-dependencies/), but total download counts are a strong proxy for a project’s relative importance in the ecosystem.

To gain insight into the latter, we’ve built [Are We PEP 740 Yet?](https://trailofbits.github.io/are-we-pep740-yet/), which tracks the adoption of PEP 740 attestations by the 360 most-downloaded packages on PyPI:

![Are We PEP 740 Yet? tracker showing 18 of the 360 most-downloaded PyPI packages have attestations](../../assets/posts/attestations-a-new-generation-of-signatures-on-pypi/52977ac92b8337b5aaed46e1ec99df62-hu-9a8f0cf78038ea67.webp)

So far, 5% of the 360 most-downloaded packages have attestations uploaded. But there’s a confounding factor: around two-thirds of the most-downloaded packages *haven’t been updated* at all since attestation enablement, meaning that we don’t yet know how many *will* have attestations, once they make a new release!

## Where do we go from here?

One thing is notably missing from all of this work: **downstream verification**.

As specified, PEP 740 concerns only the index itself: it tells PyPI how to receive and verify attestations for its own purposes as well as how to redistribute them on the public index endpoints, but it doesn’t mandate (or even define) a verification flow for installing clients (like `pip` and `uv`).

In practice, this means that the short-term impact of index-hosted attestations is limited: they introduce *transparency* to the Trusted Publisher identities used in PyPI, but downstream clients still need to *trust* PyPI itself to serve attestations honestly.

This isn’t an acceptable end state (cryptographic attestations have defensive properties only insofar as they’re ***actually verified***), so we’re looking into ways to bring verification to individual installing clients. In particular, we’re currently working on a [plugin architecture for `pip`](https://github.com/pypa/pip/issues/12766) that will enable users to [load verification logic](https://github.com/trailofbits/pip-plugin-pep740) directly into their `pip install` flows.

Longer term, we can do even better: doing “one off” verifications means that the client has no recollection of which identities *should* be trusted for which distributions. To address this, installation tools need a notion of “[trust on first use](https://en.wikipedia.org/wiki/Trust_on_first_use)” for signing identities, meaning that subsequent installations can be *halted and inspected* by a user if the attesting identity changes (or the package becomes unattested between versions).

If that sounds like a lockfile problem to you, it’s because it is! We’re following [PEP 751](https://peps.python.org/pep-0751/) closely, since it defines the metadata format that we’ll need to store expected distribution identities within. Once the Python ecosystem begins adopting standardized lockfiles, we’ll be able to use them to store and verify identities much like how hashes are used to verify distribution integrity today.

All in all, we have a bit to go before the common *default* installation flows are verifying attestations under the hood. But, unlike with earlier attempts at index-hosted signatures, we have a good idea of how to get there. In the meantime, however, there *are* demographics that can take early advantage of PyPI’s newly hosted attestations:

-   Researchers: PEP 740 attestations are built on top of Sigstore, and provide a key *verifiable* missing link between source repositories and packages (as they appear on PyPI). This makes them a great source of data for security and supply chain research!
-   Incident responders: When available, attestations drastically shorten and simplify some of the most annoying and error-prone parts of incident investigation: tracking a particular artifact back to its source, figuring out exactly when and how it was produced, and so forth.
-   Users with full control over their build systems: If you maintain an open source or professional project that fully controls its Python package dependencies (i.e., doesn’t use `pip` or another tool for resolution and installation), then you can probably work attestation verification directly into your build process! Check out our [`pypi_attestations` documentation](https://trailofbits.github.io/pypi-attestations/pypi_attestations.html) for a starting point.
