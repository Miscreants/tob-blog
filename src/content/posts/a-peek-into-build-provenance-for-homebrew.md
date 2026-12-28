---
title: "A peek into build provenance for Homebrew"
description: "Last November, we announced our collaboration with Alpha-Omega and OpenSSF to add build provenance to Homebrew. Today, we are pleased to announce that the core of that work is live and in public beta: homebrew-core is now cryptographically attesting to all bottles built in the official Homebrew CI."
type: post
location: cryptography/applied
alsoIn: []
authors: ["Joe Sweeney", "William Woodruff"]
date: 2024-05-14
image: ../../assets/og/a-peek-into-build-provenance-for-homebrew.jpg
featured: false
---

Last November, we announced our [collaboration](https://repos.openssf.org/proposals/build-provenance-and-code-signing-for-homebrew) with [Alpha-Omega](https://openssf.org/community/alpha-omega/) and [OpenSSF](https://openssf.org/) to [add build provenance to Homebrew](/cryptography/applied/adding-build-provenance-to-homebrew/).

Today, we are pleased to announce that the core of that work is live and in public beta: [homebrew-core](https://github.com/Homebrew/homebrew-core) is now [cryptographically attesting](https://github.com/Homebrew/homebrew-core/attestations) to all bottles built in the official Homebrew CI. You can verify these attestations with our (currently external, but soon upstreamed) `brew verify` command, which you can install from our tap:

![Terminal output of brew verify bash showing a valid attestation](../../assets/posts/a-peek-into-build-provenance-for-homebrew/854be3c7f07f6fc6c630c7f787760395-hu-5477c4942b63f345.webp)

This means that, from now on, each bottle built by Homebrew will come with a cryptographically verifiable statement binding the bottle’s content to the specific workflow and other build-time metadata that produced it. This metadata includes (among other things) the `git` commit and GitHub Actions run ID for the workflow that produced the bottle, making it a [SLSA Build L2](https://slsa.dev/spec/v1.0/levels#build-l2)\-compatible attestation:

![GitHub Attestations UI listing homebrew-core bottle artifacts with their workflow run, creation time, and commit](../../assets/posts/a-peek-into-build-provenance-for-homebrew/5f501d1976ab34f9c407b966204d4605-hu-7db1025e001d8522.webp)

In effect, this injects **greater transparency** into the Homebrew build process, and **diminishes the threat** posed by a compromised or malicious insider by making it impossible to trick ordinary users into installing non-CI-built bottles.

This work is still in **early beta**, and involves features and components still under [active development](https://github.blog/2024-05-02-introducing-artifact-attestations-now-in-public-beta/) within both Homebrew and GitHub. As such, we **don’t** recommend that ordinary users begin to verify provenance attestations quite yet.

For the adventurous, however, read on!

## A quick Homebrew recap

[Homebrew](https://brew.sh/) is an open-source package manager for macOS and Linux. Homebrew’s crown jewel is [homebrew-core](https://github.com/Homebrew/homebrew-core), a default repository of over 7,000 curated open-source packages that ship by default with the rest of Homebrew. homebrew-core’s packages are downloaded [hundreds of millions of times each year](https://formulae.brew.sh/analytics/install/365d/), and form the baseline tool suite (`node`, `openssl`, `python`, `go`, etc.) for programmers using macOS for development.

One of Homebrew’s core features is its use of *[bottles](https://docs.brew.sh/Bottles)*: precompiled binary distributions of each package that speed up `brew install` and ensure its consistency between individual machines. When a new formula (the machine-readable description of how the package is built) is updated or added to homebrew-core, Homebrew’s CI (orchestrated through [BrewTestBot](https://docs.brew.sh/BrewTestBot)) automatically triggers a process to create these bottles.

After a bottle is successfully built and tested, it’s time for distribution. BrewTestBot takes the compiled bottle and uploads it to [GitHub Packages](https://github.com/Homebrew/homebrew-core/packages), Homebrew’s chosen hosting service for homebrew-core. This step ensures that users can access and download the latest software version directly through Homebrew’s command-line interface. Finally, BrewTestBot updates references to the changes formula to include the latest bottle builds, ensuring that users receive the updated bottle upon their next `brew update`.

In sum: Homebrew’s bottle automation increases the *reliability* of homebrew-core by removing humans from the software building process. In doing so, it also eliminates one specific kind of supply chain risk: by lifting bottle builds away from individual Homebrew maintainers into the Homebrew CI, it reduces the likelihood that a maintainer’s *compromised development machine* could be used to launch an attack against the larger Homebrew user base<sup>1</sup>.

At the same time, there are other aspects of this scheme that an attacker could exploit: an attacker with sufficient permissions could potentially upload malicious builds directly to homebrew-core’s bottle storage, potentially leveraging [alert fatigue](https://en.wikipedia.org/wiki/Alarm_fatigue) to trick users into installing despite a checksum mismatch. More concerningly, a *compromised or rogue Homebrew maintainer* could surreptitiously replace both the bottle *and* its checksum, resulting in silently compromised installs for all users onwards.

This scenario is a singular but nonetheless serious weakness in the software supply chain, one that is well addressed by *build provenance*.

## Build provenance

In a nutshell, build provenance provides cryptographically verifiable evidence that a software package was actually built by the expected “build identity” and not tampered with or secretly inserted by a privileged attacker. In effect, build provenance offers the integrity properties of a strong cryptographic digest, combined with an assertion that the artifact was produced by a publicly auditable piece of build infrastructure.

In the case of Homebrew, that “build identity” is a [GitHub Actions workflow](https://docs.github.com/actions/learn-github-actions/understanding-github-actions), meaning that the provenance for every bottle build attests to valuable pieces of metadata like the GitHub owner and repository, the branch that the workflow was triggered from, the event that triggered the workflow, and even the exact `git` commit that the workflow ran from.

This data (and more!) is encapsulated in a machine-readable [in-toto statement](https://github.com/in-toto/attestation), giving downstream consumers the ability to express complex policies over individual attestations:

![Example in-toto provenance statement JSON for a Homebrew bottle attestation](../../assets/posts/a-peek-into-build-provenance-for-homebrew/02988d12b5d5d1f6d6b2b321ef63ea5b-hu-6baface059933236.webp)

Build provenance and provenance more generally are **not** panaceas: they aren’t a substitute for application-level protections against software downgrades or confusion attacks, and they can’t prevent “[private conversation with Satan](https://web.archive.org/web/20220327013019/https://twitter.com/shanselman/status/187572289724887041)” scenarios where the software *itself* is [malicious or compromised](https://slsa.dev/spec/v1.0/threats-overview).

Despite this, provenance *is* a valuable building block for auditable supply chains: it forces attackers into the open by committing them to public artifacts on a publicly verifiable timeline, and reduces the number of opaque format conversions that an attacker can hide their payload in. This is especially salient in cases like the recent [xz-utils backdoor](https://en.wikipedia.org/wiki/XZ_Utils_backdoor), where the attacker used a [disconnect between the upstream source repository and backdoored tarball distribution](https://tukaani.org/xz-backdoor/) to maintain their attack’s stealth. Or in other words: build provenance won’t *stop* a fully malicious maintainer, but it *will* force their attack into the open for review and incident response.

## Our implementation

Our implementation of build provenance for Homebrew is built on GitHub’s new [artifact attestations](https://github.blog/2024-05-02-introducing-artifact-attestations-now-in-public-beta/) feature. We were given early (private beta) access to the feature, including the [`generate-build-provenance`](https://github.com/github-early-access/generate-build-provenance) action and [`gh attestation`](https://cli.github.com/manual/gh_attestation) CLI, which allowed us to iterate rapidly on a design that could be easily integrated into Homebrew’s pre-existing CI.

This gives us build provenance for all *current and future* bottle builds, but we were left with a problem: Homebrew has a long “tail” of pre-existing bottles that are still referenced in formulae, including bottles built on (architecture, OS version) tuples that are no longer supported by GitHub Actions<sup>2</sup>. This tail is used extensively, leaving us with a dilemma:

1.  *Attempt to rebuild all old bottles.* This is technically and logistically infeasible, both due to the changes in GitHub Actions’ own supported runners and significant toolchain changes between macOS versions.
2.  *Only verify a bottle’s build provenance if present.* This would effectively punch a hole in the intended security contract for build provenance, allowing an attacker to downgrade to a lower degree of integrity simply by stripping off any provenance metadata.

Neither of these solutions was workable, so we sought a third. Instead of either rebuilding the world or selectively verifying, we decided to create a set of *backfilled* build attestations, signed by a completely different repository ([our tap](https://github.com/trailofbits/homebrew-brew-verify)) and [workflow](https://github.com/trailofbits/homebrew-brew-verify/blob/main/.github/workflows/backfill_signatures.yml). With a backfilled attestation behind each bottle, verification looks like a waterfall:

1.  We first check for build provenance tied to the “upstream” repository with the expected workflow, i.e. `Homebrew/homebrew-core` with `publish-commit-bottles.yml`.
2.  If the “upstream” provenance is not present, we check for a backfilled attestation before a specified [cutoff date](https://github.com/Homebrew/brew/blob/dfbf26910d514220e6453f6efdd5d9fb4d36c145/Library/Homebrew/attestation.rb#L29) from the backfill identity, i.e. `trailofbits/homebrew-brew-verify` with `backfill_signatures.yml`.
3.  If neither is present, then we produce a hard failure.

This gives us the best of both worlds: the backfill allows us to uniformly fail if no provenance or attestation is present (eliminating downgrades), without having to rebuild every old homebrew-core bottle. The cutoff date then adds an additional layer of assurance, preventing an attacker from attempting to use the backfill attestation to inject an unexpected bottle.

We expect the tail of backfilled bottle attestations to decrease over time, as formulae turn over towards newer versions. Once all reachable bottles are fully turned over, Homebrew will be able to remove the backfill check entirely and assert perfect provenance coverage!

## Verifying provenance today

As mentioned above: this feature is in an **early beta**. We’re still working out known performance and UX issues; as such, we **do not** recommend that ordinary users try it yet.

With that being said, adventuresome early adopters can give it a try with two different interfaces:

1.  A dedicated `brew verify` command, available via our [third-party tap](https://github.com/trailofbits/homebrew-brew-verify)
2.  An early upstream integration into `brew install` itself.

For `brew verify`, simply install our third-party tap. Once installed, the `brew verify` subcommand will become usable:

```bash
brew update
brew tap trailofbits/homebrew-brew-verify
brew verify --help
brew verify bash
```

Going forward, we’ll be working with Homebrew to upstream `brew verify` directly into `brew` as a developer command.

For `brew install` itself, set `HOMEBREW_VERIFY_ATTESTATIONS=1` in your environment:

```bash
brew update
export HOMEBREW_VERIFY_ATTESTATIONS=1
brew install cowsay
```

Regardless of how you choose to experiment with this new features, certain caveats apply:

-   Both `brew verify` and `brew install` wrap the [gh CLI](https://cli.github.com/) internally, and will bootstrap `gh` locally if it isn’t already installed. We intend to replace our use of `gh attestation` with a pure-Ruby verifier in the medium term.
-   The build provenance beta depends on authenticated GitHub API endpoints, meaning that `gh` must have access to a suitable access credential. If you experience initial failures with `brew verify` or `brew install`, try running `gh auth login` or setting `HOMEBREW_GITHUB_API_TOKEN` to a [personal access token](https://github.com/settings/tokens/new) with minimal permissions.

If you hit a bug or unexpected behavior while experimenting with `brew install`, please [report it](https://github.com/Homebrew/brew/issues/new/choose)! Similarly, for `brew verify`: please send any reports [directly to us](https://github.com/trailofbits/homebrew-brew-verify/issues/new).

## Looking forward

Everything above concerns homebrew-core, the official repository of Homebrew formulae. But Homebrew also supports third-party repositories (“[taps](https://docs.brew.sh/Taps)”), which provide a [minority](https://github.com/hashicorp/homebrew-tap)–[but](https://github.com/mongodb/homebrew-brew)–[significant](https://github.com/heroku/homebrew-brew) number of overall bottle installs. These repositories *also* deserve build provenance, and we [have ideas](https://repos.openssf.org/proposals/build-provenance-and-code-signing-for-homebrew#sigstore-signatures-for-third-party-taps) for accomplishing that!

Further out, we plan to take a stab at *source provenance as* well: Homebrew’s formulae already hash-pin their source artifacts, but we can go a step further and additionally assert that source artifacts are produced by the repository (or other signing identity) that’s latent in their URL or otherwise embedded into the formula specification. This will compose nicely with GitHub’s [artifact attestations](https://docs.github.com/en/actions/security-guides/using-artifact-attestations-to-establish-provenance-for-builds), enabling a hypothetical DSL:

![Example Homebrew formula DSL showing hypothetical attestation block syntax for a formula](../../assets/posts/a-peek-into-build-provenance-for-homebrew/84f293140e8f103082c39c700281ed7c-hu-53fb41cc02f47bd8.webp)

Stay tuned for further updates in this space and, as always, don’t hesitate to [contact us](http://opensource@trailofbits.com)! We’re interested in collaborating on similar improvements for [other](https://crates.io/) open-source [packaging](https://pypi.org/) [ecosystems](https://packagist.org/), and would love to hear from you.

Last but not least, we’d like to offer our gratitude to [Homebrew’s maintainers](https://github.com/Homebrew/brew?tab=readme-ov-file#who-we-are) for their development and review throughout the process. We’d also like to thank [Dustin Ingram](http://github.com/di) for his authorship and design on the [original proposal](https://repos.openssf.org/proposals/build-provenance-and-code-signing-for-homebrew), the GitHub Package Security team, as well as [Michael Winser](https://twitter.com/michaelwinser) and the rest of [Alpha-Omega](https://alpha-omega.dev/) for their vision and support for a better, more secure software supply chain.

<small><sup>1</sup>In the not-too-distant past, Homebrew’s bottles were produced by maintainers on their own development machines and uploaded to a shared [Bintray](https://jfrog.com/blog/into-the-sunset-bintray-jcenter-gocenter-and-chartcenter/) account. [Mike McQuaid’s 2023 talk](https://mikemcquaid.com/talks/homebrews-great-migration/) provides an excellent overview on the history of Homebrew’s transition to CI/CD builds.</small>  
<sup>2</sup>Or easy to provide with [self-hosted runners](https://docs.github.com/en/actions/hosting-your-own-runners/managing-self-hosted-runners/about-self-hosted-runners), which Homebrew uses for some builds.
